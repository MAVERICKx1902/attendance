import os
import sys
import csv
import tempfile
import uuid
from datetime import datetime, date
import openpyxl
from openpyxl.utils import get_column_letter

sys.path.append(os.path.abspath(os.path.dirname(__file__)))
from backend.api.db import get_db_cursor

COLUMNS = ['EmployeeCode', 'LeaveStatus', 'LeaveCode', 'FromDate', 'ToDate', 'IsApproved', 'ApprovedBy', 'Remarks', 'Reason', 'Session']

COLUMN_WIDTHS = {
    'A': 14.0,
    'B': 9.140625,
    'C': 10.28515625,
    'D': 10.42578125,
    'E': 13.0,
    'F': 13.0,
    'G': 13.0,
    'H': 13.0,
    'I': 13.0,
    'J': 13.0,
}


def _to_minutes(val):
    """Normalize numeric or 'HH:MM[:SS]' duration values into minutes."""
    if val is None:
        return 0
    if isinstance(val, (int, float)):
        return float(val)
    s = str(val).strip()
    if not s:
        return 0
    if ':' in s:
        parts = s.split(':')
        try:
            return int(parts[0]) * 60 + int(parts[1])
        except (ValueError, IndexError):
            return 0
    try:
        return float(s)
    except ValueError:
        return 0


def _to_excel_datetime(val):
    """Convert date/datetime/string into a midnight datetime object for Excel date cells."""
    if isinstance(val, datetime):
        return val.replace(hour=0, minute=0, second=0, microsecond=0)
    if isinstance(val, date):
        return datetime(val.year, val.month, val.day)
    s = str(val).strip()[:10]
    return datetime.strptime(s, '%Y-%m-%d')


def _infer_session(session, val_status, late_by=None, early_by=None):
    """Resolve Session ('All', 'Session 1', 'Session 2') using explicit value or late/early timing."""
    if session and str(session).strip() in ('All', 'Session 1', 'Session 2'):
        return str(session).strip()
    if val_status >= 1:
        return 'All'
    if _to_minutes(late_by) > _to_minutes(early_by):
        return 'Session 1'
    return 'Session 2'


def fetch_leave_records(month_str='2026-08', approved_by='Smart', default_remarks='test', default_reason='test'):
    """
    Query database for leaves in the given month and map them to the 10-column schema:
    [EmployeeCode, LeaveStatus, LeaveCode, FromDate, ToDate, IsApproved, ApprovedBy, Remarks, Reason, Session]
    """
    records = []
    try:
        with get_db_cursor() as cur:
            cur.execute("""
                SELECT 
                    COALESCE(e.employee_code::text, e.employee_id::text) as emp_code,
                    al.attendance_date,
                    al.leave_type,
                    al.leave_status,
                    al.status_code,
                    al.applicable_session,
                    al.remarks,
                    al.late_by,
                    al.early_by
                FROM attendance_logs al
                JOIN employees e ON al.employee_id = e.employee_id
                WHERE TO_CHAR(al.attendance_date, 'YYYY-MM') = %s
                  AND (al.is_on_leave = true OR al.leave_type IS NOT NULL)
                ORDER BY emp_code, al.attendance_date;
            """, (month_str,))
            db_data = cur.fetchall()

            for r in db_data:
                emp_code, att_date, l_type, l_status, st_code, session, remarks, late_by, early_by = r

                # 1. Normalize Leave Code
                clean_code = l_type
                if not clean_code:
                    if 'PL' in (st_code or ''):
                        clean_code = 'PL'
                    elif 'CL' in (st_code or ''):
                        clean_code = 'CL'
                    elif 'SL' in (st_code or ''):
                        clean_code = 'SL'
                    else:
                        clean_code = 'PL'

                # 2. Normalize Leave Status (1, 0.5, 0.25)
                raw_status = float(l_status) if l_status is not None else 1.0
                if raw_status.is_integer():
                    val_status = int(raw_status)
                else:
                    val_status = round(raw_status, 2)

                # 3. Normalize Session ('All', 'Session 1', 'Session 2')
                sess = _infer_session(session, val_status, late_by, early_by)

                # 4. Native datetime for Excel (yyyy-mm-dd)
                dt_val = _to_excel_datetime(att_date)

                # 5. Remarks & Reason
                rem = remarks.strip() if (remarks and remarks.strip()) else default_remarks
                res = default_reason

                emp_val = int(emp_code) if str(emp_code).isdigit() else str(emp_code)

                records.append([
                    emp_val,
                    val_status,
                    clean_code,
                    dt_val,
                    dt_val,
                    True,
                    approved_by,
                    rem,
                    res,
                    sess
                ])
    except Exception as e:
        print(f"[Warning] Failed to fetch leave rows from database for {month_str}: {e}")

    return records


def generate_software_upload_template(month_str='2026-08', template_only=False, output_path=None, approved_by='Smart', default_remarks='test', default_reason='test'):
    """
    Generate a plain single-sheet Excel workbook (.xlsx) matching LEAVE ENTRIES UPLOAD - REFERENCE.xlsx.
    Sheet title: "Sheet1", Date format: yyyy-mm-dd, no colors or extra styling.
    """
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Sheet1"

    for col_letter, width in COLUMN_WIDTHS.items():
        ws.column_dimensions[col_letter].width = width

    # Header row (Row 1)
    ws.append(COLUMNS)

    # Data rows
    if template_only:
        leave_rows = []
    else:
        leave_rows = fetch_leave_records(month_str, approved_by, default_remarks, default_reason)
        if not leave_rows:
            try:
                from backend.services.leave_application_service import apply_leaves_for_month
                calc_res = apply_leaves_for_month(month_str, save=False, default_remarks=default_remarks)
                for rec in calc_res.get('records', []):
                    emp_code = rec['emp_code']
                    emp_val = int(emp_code) if str(emp_code).isdigit() else str(emp_code)
                    dt_val = _to_excel_datetime(rec['date'])
                    raw_status = float(rec['leave_status'])
                    val_status = int(raw_status) if raw_status.is_integer() else round(raw_status, 2)
                    leave_rows.append([
                        emp_val,
                        val_status,
                        rec['leave_type'],
                        dt_val,
                        dt_val,
                        True,
                        approved_by,
                        default_remarks,
                        default_reason,
                        rec['session']
                    ])
            except Exception as e:
                print(f"[Warning] Auto-calc fallback failed: {e}")

    if leave_rows:
        for row_idx, r_vals in enumerate(leave_rows, 2):
            for col_idx, val in enumerate(r_vals, 1):
                cell = ws.cell(row=row_idx, column=col_idx, value=val)
                if col_idx in (4, 5):
                    cell.number_format = 'yyyy-mm-dd'
    else:
        dt_sample = _to_excel_datetime(f'{month_str}-10')
        sample_row = [182020001, 1, 'CL', dt_sample, dt_sample, True, approved_by, default_remarks, default_reason, 'All']
        ws.append(sample_row)
        ws.cell(row=2, column=4).number_format = 'yyyy-mm-dd'
        ws.cell(row=2, column=5).number_format = 'yyyy-mm-dd'

    if not output_path:
        temp_dir = tempfile.gettempdir()
        formatted_month = month_str.replace('-', '_')
        output_path = os.path.join(temp_dir, f"Software_Upload_Template_{formatted_month}_{uuid.uuid4().hex[:8]}.xlsx")

    wb.save(output_path)
    return output_path


def generate_software_upload_csv(month_str='2026-08', template_only=False, output_path=None, approved_by='Smart', default_remarks='test', default_reason='test'):
    """
    Generate a CSV file (.csv) matching the exact software upload schema with yyyy-mm-dd dates.
    """
    if template_only:
        leave_rows = []
    else:
        leave_rows = fetch_leave_records(month_str, approved_by, default_remarks, default_reason)

    if not output_path:
        temp_dir = tempfile.gettempdir()
        formatted_month = month_str.replace('-', '_')
        output_path = os.path.join(temp_dir, f"Software_Upload_Template_{formatted_month}_{uuid.uuid4().hex[:8]}.csv")

    with open(output_path, 'w', newline='', encoding='utf-8') as f:
        writer = csv.writer(f)
        writer.writerow(COLUMNS)
        if leave_rows:
            for row in leave_rows:
                formatted_row = list(row)
                formatted_row[3] = row[3].strftime('%Y-%m-%d') if hasattr(row[3], 'strftime') else str(row[3])[:10]
                formatted_row[4] = row[4].strftime('%Y-%m-%d') if hasattr(row[4], 'strftime') else str(row[4])[:10]
                writer.writerow(formatted_row)
        else:
            writer.writerow([182020001, 1, 'CL', f'{month_str}-10', f'{month_str}-10', True, approved_by, default_remarks, default_reason, 'All'])

    return output_path


if __name__ == '__main__':
    xlsx_file = generate_software_upload_template('2026-08', output_path='test_ref.xlsx')
    csv_file = generate_software_upload_csv('2026-08', output_path='test_ref.csv')
    print("Generated xlsx:", xlsx_file)
    print("Generated csv:", csv_file)
    with open('test_ref.csv', 'r') as f:
        print("\nFirst 10 lines of CSV:")
        for _ in range(10):
            print(f.readline().strip())
