"""
Autocrat Attendance - Database to Calculations.xlsx Exporter
Connects directly to PostgreSQL (AUTOCRAT ENGINEERS) and exports 
any specified month into the exact Calculations.xlsx multi-sheet format
matching original styles, company groupings, banners, spaces, and fonts.
"""

import os
import sys
import argparse
from datetime import datetime
import psycopg2
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

sys.stdout.reconfigure(encoding='utf-8')

DB_CONFIG = {
    "host": os.environ.get("PGHOST", "localhost"),
    "port": int(os.environ.get("PGPORT", 5432)),
    "dbname": os.environ.get("PGDATABASE", "AUTOCRAT ENGINEERS"),
    "user": os.environ.get("PGUSER", "postgres"),
    "password": os.environ.get("PGPASSWORD", "12345")
}

def clean_str(val):
    """
    Sanitize text to guarantee valid XML and avoid Excel parser bugs:
    1. Replaces Unicode fractions (½, ¾, ¼) with clean ASCII (1/2, 3/4, 1/4)
       which prevents Excel's inlineStr streaming parser offset crash in large XML worksheets.
    2. Filters out illegal XML control characters (below ASCII 32, except tab, newline, CR).
    """
    if val is None:
        return None
    if isinstance(val, (int, float)):
        return val
    s = str(val)
    s = s.replace('½', '1/2').replace('¾', '3/4').replace('¼', '1/4')
    s = ''.join(c for c in s if ord(c) >= 32 or c in ('\t', '\n', '\r'))
    return s.strip()

def get_connection():
    return psycopg2.connect(**DB_CONFIG)

def list_available_months():
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("""
        SELECT TO_CHAR(attendance_date, 'YYYY-MM') as month, COUNT(*) as logs,
               MIN(attendance_date) as start_date, MAX(attendance_date) as end_date
        FROM attendance_logs 
        GROUP BY month 
        ORDER BY month;
    """)
    rows = cur.fetchall()
    conn.close()
    return rows

def export_month_calculations(target_month: str, output_path: str = None):
    """
    Exports a specific month (YYYY-MM) from PostgreSQL 'AUTOCRAT ENGINEERS'
    into the exact Calculations.xlsx multi-sheet format with original styling,
    spacing, company groupings, and DOJ handling.
    """
    conn = get_connection()
    cur = conn.cursor()

    print(f"\n=======================================================")
    print(f">> Exporting Attendance for Month: {target_month}")
    print(f"   Database: {DB_CONFIG['dbname']} on {DB_CONFIG['host']}:{DB_CONFIG['port']}")
    print(f"=======================================================")

    # 1. Fetch Distinct Dates for the target month
    cur.execute("""
        SELECT DISTINCT attendance_date 
        FROM attendance_logs 
        WHERE TO_CHAR(attendance_date, 'YYYY-MM') = %s 
        ORDER BY attendance_date;
    """, (target_month,))
    date_rows = cur.fetchall()
    if not date_rows:
        conn.close()
        raise ValueError(f"No attendance records found in database for month: {target_month}")

    month_dates = [r[0] for r in date_rows]
    str_dates = [d.strftime('%Y-%m-%d') for d in month_dates]
    start_d_str = month_dates[0].strftime('%d-%b-%Y')
    end_d_str = month_dates[-1].strftime('%d-%b-%Y')
    date_range_str = f"{start_d_str} to {end_d_str}"
    num_dates = len(month_dates)
    print(f"Date range: {date_range_str} ({num_dates} days)")

    # 2. Fetch Active Employees with company assignment
    cur.execute("""
        SELECT 
            e.employee_id,
            e.employee_code,
            e.employee_name,
            COALESCE(c.company_f_name, 'Plot 21 & 22') as company_name,
            COALESCE(d.department_f_name, 'General') as department,
            COALESCE(des.designations_name, 'Staff') as designation,
            e.doj,
            CASE WHEN e.status = '1' OR e.status ILIKE 'active' OR e.status IS NULL THEN 'TRUE' ELSE 'FALSE' END as is_active,
            c.company_id
        FROM employees e
        LEFT JOIN companies c ON e.company_id = c.company_id
        LEFT JOIN departments d ON e.department_id = d.department_id
        LEFT JOIN designations des ON e.designation = des.designation_id
        ORDER BY e.employee_id;
    """)
    emp_records = cur.fetchall()
    emp_map = {}
    for r in emp_records:
        eid, ecode, ename, cname, dept, desig, doj, is_active, cid = r
        code_str = str(ecode) if ecode else str(eid)
        emp_map[eid] = {
            "emp_id": eid,
            "emp_code": code_str,
            "emp_name": ename,
            "company_name": cname,
            "department": dept,
            "designation": desig,
            "doj": doj.strftime('%Y-%m-%d') if doj else '',
            "is_active": is_active,
            "company_id": cid
        }
    print(f"Total Employees loaded: {len(emp_map)}")

    # 3. Fetch Attendance Logs for the target month
    cur.execute("""
        SELECT 
            a.attendance_date,
            e.employee_id,
            e.employee_code,
            e.employee_name,
            COALESCE(d.department_f_name, 'General') as department,
            COALESCE(des.designations_name, 'Staff') as designation,
            e.doj,
            'GS' as shift_code,
            '09:00:00' as begin_time,
            '18:00:00' as end_time,
            a.in_time,
            a.out_time,
            COALESCE(a.duration, 0) as duration,
            COALESCE(a.late_by, 0) as late_by,
            COALESCE(a.early_by, 0) as early_by,
            a.leave_type,
            COALESCE(a.leave_status, 0) as leave_status,
            a.status as att_status,
            COALESCE(a.detailed_status_code, a.status_code, a.status) as status_code,
            COALESCE(a.complin_free_status, '') as complin_free_status,
            COALESCE(a.total_duration, 0) as total_duration,
            COALESCE(a.punch_records, '') as punch_records,
            COALESCE(c.company_f_name, 'Plot 21 & 22') as company_name,
            COALESCE(loc.location_name, 'Unit 1') as location
        FROM attendance_logs a
        JOIN employees e ON a.employee_id = e.employee_id
        LEFT JOIN companies c ON e.company_id = c.company_id
        LEFT JOIN departments d ON e.department_id = d.department_id
        LEFT JOIN designations des ON e.designation = des.designation_id
        LEFT JOIN locations loc ON e.location = loc.location_id
        WHERE TO_CHAR(a.attendance_date, 'YYYY-MM') = %s
          AND (e.doj IS NULL OR a.attendance_date >= e.doj)
        ORDER BY a.attendance_date, e.employee_id;
    """, (target_month,))
    att_logs = cur.fetchall()
    print(f"Total Attendance logs for {target_month}: {len(att_logs)}")

    # 4. Fetch Leave Balances for Sheet 3 (matching exact official columns)
    cur.execute("""
        SELECT 
            e.employee_name,
            e.employee_code,
            COALESCE(c.company_f_name, 'Plot 21 & 22') as company,
            COALESCE(d.department_f_name, 'General') as department,
            COALESCE(MAX(CASE WHEN lt.leave_type_code = 'RHO' THEN elb.leave_balance END), 2) as rho,
            COALESCE(MAX(CASE WHEN lt.leave_type_code = 'COFF' THEN elb.leave_balance END), 0) as coff,
            COALESCE(MAX(CASE WHEN lt.leave_type_code = 'CL' THEN elb.leave_balance END), 10) as cl,
            COALESCE(MAX(CASE WHEN lt.leave_type_code = 'PL' THEN elb.leave_balance END), 12) as pl,
            COALESCE(MAX(CASE WHEN lt.leave_type_code = 'SL' THEN elb.leave_balance END), 8) as sl,
            COALESCE(MAX(CASE WHEN lt.leave_type_code = 'AE-COFF' THEN elb.leave_balance END), 0) as ae_coff,
            COALESCE(MAX(CASE WHEN lt.leave_type_code = 'LOP' THEN elb.leave_balance END), 0) as lop
        FROM employees e
        LEFT JOIN companies c ON e.company_id = c.company_id
        LEFT JOIN departments d ON e.department_id = d.department_id
        LEFT JOIN employee_leave_balance elb ON e.employee_id = elb.employee_id
        LEFT JOIN leave_types lt ON elb.leave_type_id = lt.leave_type_id
        GROUP BY e.employee_name, e.employee_code, c.company_f_name, d.department_f_name
        ORDER BY e.employee_code;
    """)
    leave_summary_rows = cur.fetchall()
    print(f"Leave summaries computed: {len(leave_summary_rows)}")

    conn.close()

    # Build Daily Status Lookup: (emp_id, date_str) -> status_code
    daily_status_map = {}
    emp_max_date_map = {}
    for log in att_logs:
        adate = log[0].strftime('%Y-%m-%d')
        eid = log[1]
        code = log[18]
        daily_status_map[(eid, adate)] = code
        if eid not in emp_max_date_map or adate > emp_max_date_map[eid]:
            emp_max_date_map[eid] = adate

    wb = openpyxl.Workbook()
    wb.remove(wb.active)

    # =========================================================================
    # EXACT STYLES (Matching official Calculations.xlsx replica)
    # =========================================================================
    border_thin_gray = Border(
        left=Side(style='thin', color='D3D3D3'),
        right=Side(style='thin', color='D3D3D3'),
        top=Side(style='thin', color='D3D3D3'),
        bottom=Side(style='thin', color='D3D3D3')
    )
    font_title_banner = Font(name="Arial", size=9, bold=True, color="000000")
    font_header_dates = Font(name="Arial", size=6, bold=True, color="000000")
    font_header_cols = Font(name="Arial", size=7, bold=True, color="000000")
    font_data_cell = Font(name="Arial", size=7, bold=False, color="000000")

    align_center_top = Alignment(horizontal="center", vertical="top", wrap_text=True)
    align_left_top = Alignment(horizontal="left", vertical="top", wrap_text=True)
    align_banner = Alignment(horizontal="center", vertical="center")

    summary_headers = ['P', 'A', 'LOP', 'CL', 'PL', 'SL', 'COFF', 'H', 'HP', 'WO', 'WOP']
    total_cols = 45  # Fixed 45 columns: A to AS (1 to 45)

    def calc_summary_counts(days):
        p = 0.0; a = 0.0; lop = 0.0; cl = 0.0; pl = 0.0; sl = 0.0; coff = 0.0; h = 0.0; hp = 0.0; wo = 0.0; wop = 0.0
        for st in days:
            if not st:
                continue
            st = str(st).strip()
            if st in ['P', 'Present', 'P(OD)']:
                p += 1.0
            elif st in ['¾P', '3/4P']:
                p += 0.75; a += 0.25
            elif st in ['½P', '1/2P']:
                p += 0.5; a += 0.5
            elif '½P(LOP)' in st or '1/2P(LOP)' in st:
                p += 0.5; a += 0.5
            elif '½P(L)(CL)' in st or '1/2P(L)(CL)' in st or '½P(CL)' in st:
                p += 0.5; cl += 0.5
            elif '½P(L)(PL)' in st or '1/2P(L)(PL)' in st or '½P(PL)' in st:
                p += 0.5; pl += 0.5
            elif '½P(L)(SL)' in st or '1/2P(L)(SL)' in st or '½P(SL)' in st:
                p += 0.5; sl += 0.5
            elif st in ['L(CL)', 'CL']:
                cl += 1.0
            elif st in ['L(PL)', 'PL']:
                pl += 1.0
            elif st in ['L(SL)', 'SL']:
                sl += 1.0
            elif st in ['L(COFF)', 'COFF']:
                coff += 1.0
            elif st in ['LOP']:
                lop += 1.0
            elif st in ['WO', 'On WeeklyOff']:
                wo += 1.0
            elif st in ['WOA']:
                a += 1.0
            elif st in ['HO', 'H', 'HL', 'Holiday']:
                h += 1.0
            elif st in ['HOA']:
                a += 1.0
            elif st in ['A', 'Absent']:
                a += 1.0
            elif st in ['HP']:
                hp += 1.0
            elif st in ['WOP']:
                wop += 1.0

        def fmt(v):
            if v == int(v):
                return str(int(v))
            return str(round(v, 2))

        return [fmt(p), fmt(a), fmt(lop), fmt(cl), fmt(pl), fmt(sl), fmt(coff), fmt(h), fmt(hp), fmt(wo), fmt(wop)]

    # =========================================================================
    # SHEET 1: Monthly_BasicReportForEmployee (Multi-Company Sections with Spacing)
    # =========================================================================
    ws1 = wb.create_sheet(title="Monthly_BasicReportForEmployee")

    # Column Widths matching original
    ws1.column_dimensions['A'].width = 6.55
    ws1.column_dimensions['B'].width = 7.66
    ws1.column_dimensions['C'].width = 25.0
    for c in range(4, 35):
        ws1.column_dimensions[get_column_letter(c)].width = 3.44

    summary_widths = [2.11, 2.11, 3.22, 3.22, 2.89, 3.22, 4.33, 2.11, 2.66, 2.66, 3.66]
    for i, w in enumerate(summary_widths):
        ws1.column_dimensions[get_column_letter(35 + i)].width = w

    # Priority order of companies matching original
    company_order = ['Plot 182', 'Plot 21 & 22', 'Plot 263(D)', 'SVJ HR', 'AE-Walson(U-1)', 'Eminent']
    
    # Group employees by company
    company_groups = {}
    for eid, emp in sorted(emp_map.items(), key=lambda x: str(x[1]['emp_code'])):
        cname = emp['company_name']
        if cname not in company_groups:
            company_groups[cname] = []
        company_groups[cname].append((eid, emp))

    ordered_companies = [c for c in company_order if c in company_groups]
    for c in sorted(company_groups.keys()):
        if c not in ordered_companies:
            ordered_companies.append(c)

    current_row = 1
    for comp_idx, comp_name in enumerate(ordered_companies):
        emps_in_comp = company_groups[comp_name]
        if not emps_in_comp:
            continue

        if comp_idx == 0:
            # Row 1: Empty spacing row at top with height 6.15
            ws1.row_dimensions[current_row].height = 6.15
            current_row += 1
        else:
            # Empty spacing row between company sections with height 15.0 and gray borders
            ws1.row_dimensions[current_row].height = 15.0
            for col_idx in range(1, total_cols + 1):
                cell = ws1.cell(row=current_row, column=col_idx, value='')
                cell.border = border_thin_gray
            current_row += 1

        # Banner Row 1: Company Name
        r_comp = current_row
        ws1.cell(row=r_comp, column=1, value=comp_name)
        ws1.merge_cells(start_row=r_comp, start_column=1, end_row=r_comp, end_column=total_cols)
        ws1.row_dimensions[r_comp].height = 18.0
        for col_idx in range(1, total_cols + 1):
            cell = ws1.cell(row=r_comp, column=col_idx)
            cell.font = font_title_banner
            cell.alignment = align_banner
        current_row += 1

        # Banner Row 2: Report Title
        r_title = current_row
        ws1.cell(row=r_title, column=1, value="Monthly Basic Attendance Report")
        ws1.merge_cells(start_row=r_title, start_column=1, end_row=r_title, end_column=total_cols)
        ws1.row_dimensions[r_title].height = 18.0
        for col_idx in range(1, total_cols + 1):
            cell = ws1.cell(row=r_title, column=col_idx)
            cell.font = font_title_banner
            cell.alignment = align_banner
        current_row += 1

        # Banner Row 3: Date Range
        r_range = current_row
        ws1.cell(row=r_range, column=1, value=date_range_str)
        ws1.merge_cells(start_row=r_range, start_column=1, end_row=r_range, end_column=total_cols)
        ws1.row_dimensions[r_range].height = 18.0
        for col_idx in range(1, total_cols + 1):
            cell = ws1.cell(row=r_range, column=col_idx)
            cell.font = font_title_banner
            cell.alignment = align_banner
        current_row += 1

        # Header Row 4: Dates Header (01-Aug... in 31 slots) & Summary Headers (P, A, LOP... at cols 35-45)
        r_dates = current_row
        ws1.row_dimensions[r_dates].height = 19.2
        for c in range(1, 4):
            ws1.cell(row=r_dates, column=c, value='')
        for i in range(31):
            val = month_dates[i].strftime('%d-%b') if i < len(month_dates) else ''
            ws1.cell(row=r_dates, column=4 + i, value=val)
        for i, sh in enumerate(summary_headers):
            ws1.cell(row=r_dates, column=35 + i, value=sh)
        for col_idx in range(1, total_cols + 1):
            cell = ws1.cell(row=r_dates, column=col_idx)
            cell.font = font_header_dates
            cell.alignment = align_center_top
            cell.border = border_thin_gray
        current_row += 1

        # Header Row 5: Column Headers (No, Code, Emp Name, 1-Sat... in 31 slots)
        r_cols = current_row
        ws1.row_dimensions[r_cols].height = 15.6
        ws1.cell(row=r_cols, column=1, value="No")
        ws1.cell(row=r_cols, column=2, value="Code")
        ws1.cell(row=r_cols, column=3, value="Emp Name")
        for i in range(31):
            if i < len(month_dates):
                d = month_dates[i]
                val = f"{d.day}-{d.strftime('%a')}"
            else:
                val = ''
            ws1.cell(row=r_cols, column=4 + i, value=val)
        for i in range(len(summary_headers)):
            ws1.cell(row=r_cols, column=35 + i, value='')
        for col_idx in range(1, total_cols + 1):
            cell = ws1.cell(row=r_cols, column=col_idx)
            cell.font = font_header_cols
            cell.alignment = align_center_top
            cell.border = border_thin_gray
        current_row += 1

        # Data Rows for this company
        for emp_num, (eid, emp) in enumerate(emps_in_comp, 1):
            r_data = current_row
            ws1.row_dimensions[r_data].height = 19.2

            c_no = ws1.cell(row=r_data, column=1, value=emp_num)
            c_no.font = font_data_cell
            c_no.alignment = align_center_top
            c_no.border = border_thin_gray

            c_code = ws1.cell(row=r_data, column=2, value=clean_str(emp['emp_code']))
            c_code.font = font_data_cell
            c_code.alignment = align_center_top
            c_code.border = border_thin_gray

            c_name = ws1.cell(row=r_data, column=3, value=clean_str(emp['emp_name']))
            c_name.font = font_data_cell
            c_name.alignment = align_left_top
            c_name.border = border_thin_gray

            emp_cutoff = emp_max_date_map.get(eid)
            emp_doj = emp.get('doj')

            row_days = []
            for i in range(31):
                if i < len(str_dates):
                    ds = str_dates[i]
                    if emp_doj and ds < emp_doj:
                        st = ''
                    else:
                        st = daily_status_map.get((eid, ds))
                        if st is None:
                            if emp_cutoff and ds > emp_cutoff:
                                st = '-'
                            else:
                                d_dt = datetime.strptime(ds, '%Y-%m-%d').date()
                                st = 'WO' if d_dt.weekday() == 6 else 'A'
                        if st == 'Present': st = 'P'
                        elif st == 'Absent': st = 'A'
                        elif st == 'On WeeklyOff': st = 'WO'
                        st = clean_str(st)
                    row_days.append(st)
                else:
                    row_days.append('')

            for i, st in enumerate(row_days):
                c_stat = ws1.cell(row=r_data, column=4 + i, value=st if st is not None else '')
                c_stat.font = font_data_cell
                c_stat.alignment = align_center_top
                c_stat.border = border_thin_gray

            # Summary Counters at columns 35 to 45 (AI to AS)
            summary_values = calc_summary_counts(row_days)
            for s_idx, s_val in enumerate(summary_values):
                c_sum = ws1.cell(row=r_data, column=35 + s_idx, value=s_val)
                c_sum.font = font_data_cell
                c_sum.alignment = align_center_top
                c_sum.border = border_thin_gray

            current_row += 1

    # =========================================================================
    # SHEET 2: Attendance Export logs
    # =========================================================================
    ws2 = wb.create_sheet(title="Attendance Export logs")
    log_headers = [
        'Attendance Date', 'Employee Code', 'Employee Name', 'Department', 'Designation', 
        'DOJ', 'Shift Code', 'Begin Time', 'End Time', 'In Time', 'Out Time', 'Duration', 
        'LateBy', 'EarlyBy', 'LeaveType', 'Leave Status', 'Att Status', 'Status Code', 
        'ComplinFreeStatus', 'TotalDuration', 'Punch Records', 'Location'
    ]
    ws2.append(log_headers)

    ws2.column_dimensions['A'].width = 12.0
    ws2.column_dimensions['B'].width = 12.0
    ws2.column_dimensions['C'].width = 28.0
    ws2.column_dimensions['D'].width = 16.0
    ws2.column_dimensions['E'].width = 16.0
    ws2.column_dimensions['F'].width = 12.0
    ws2.column_dimensions['G'].width = 10.0
    for col_c in ['H', 'I', 'J', 'K', 'L', 'M', 'N']:
        ws2.column_dimensions[col_c].width = 10.0
    for col_c in ['O', 'P', 'Q', 'R', 'S', 'T']:
        ws2.column_dimensions[col_c].width = 12.0
    ws2.column_dimensions['U'].width = 25.0
    ws2.column_dimensions['V'].width = 14.0

    for col_num in range(1, len(log_headers) + 1):
        cell = ws2.cell(row=1, column=col_num)
        cell.font = Font(name="Calibri", size=11, bold=True, color="000000")
        cell.alignment = Alignment(vertical="center")

    for log in att_logs:
        log_d = log[0].strftime('%Y-%m-%d') if log[0] else ''
        emp_doj_s = log[6].strftime('%Y-%m-%d') if log[6] else ''
        if emp_doj_s and log_d and log_d < emp_doj_s:
            continue
        ws2.append([
            log[0].strftime('%Y-%m-%d') if log[0] else '',
            clean_str(log[2]) if log[2] else str(log[1]),
            clean_str(log[3]),
            clean_str(log[4]),
            clean_str(log[5]),
            log[6].strftime('%Y-%m-%d') if log[6] else '',
            clean_str(log[7]),
            clean_str(log[8]) if log[8] else '09:00:00',
            clean_str(log[9]) if log[9] else '18:00:00',
            clean_str(log[10]) if log[10] else None,
            clean_str(log[11]) if log[11] else None,
            log[12],
            log[13],
            log[14],
            clean_str(log[15]) or '',
            float(log[16]) if log[16] is not None else 0.0,
            clean_str(log[17]) or 'Present',
            clean_str(log[18]) or 'P',
            clean_str(log[19]) or '',
            log[20] or 0,
            clean_str(log[21]) or '',
            clean_str(log[23]) or 'Unit 1'
        ])

    # =========================================================================
    # SHEET 3: Leave Summary (Matching exact official layout: Name, Code, Company...)
    # =========================================================================
    ws3 = wb.create_sheet(title="Leave Summary")
    ls_headers = [
        'Employee Name', 'Employee Code', 'Company', 'Department', 
        'RHO-Balance', 'COFF-Balance', 'CL-Balance', 'PL-Balance', 
        'SL-Balance', 'AE-COFF-Balance', 'LOP-Balance'
    ]
    ws3.append(ls_headers)

    ws3.column_dimensions['A'].width = 24.0
    ws3.column_dimensions['B'].width = 14.0
    ws3.column_dimensions['C'].width = 20.0
    ws3.column_dimensions['D'].width = 18.0
    for c_letter in ['E', 'F', 'G', 'H', 'I', 'J', 'K']:
        ws3.column_dimensions[c_letter].width = 11.0

    fill_gray_header = PatternFill(start_color="7A7A7A", end_color="7A7A7A", fill_type="solid")
    font_white_header = Font(name="Calibri", size=11, bold=False, color="FFFFFF")

    for col_num in range(1, len(ls_headers) + 1):
        cell = ws3.cell(row=1, column=col_num)
        cell.fill = fill_gray_header
        cell.font = font_white_header
        cell.alignment = Alignment(vertical="center")

    for r in leave_summary_rows:
        ws3.append([
            clean_str(r[0]), # Name
            clean_str(r[1]), # Code
            clean_str(r[2]), # Company
            clean_str(r[3]), # Dept
            float(r[4] or 2),  # RHO
            float(r[5] or 0),  # COFF
            float(r[6] or 10), # CL
            float(r[7] or 12), # PL
            float(r[8] or 8),  # SL
            float(r[9] or 0),  # AE-COFF
            float(r[10] or 0)  # LOP
        ])

    # =========================================================================
    # SHEET 4: File format to upload (Exact official replica)
    # =========================================================================
    ws4 = wb.create_sheet(title="File format to upload")
    ws4.column_dimensions['A'].width = 15.55
    ws4.column_dimensions['B'].width = 17.33
    ws4.column_dimensions['C'].width = 15.44
    ws4.column_dimensions['D'].width = 11.11
    ws4.column_dimensions['E'].width = 11.11
    ws4.column_dimensions['F'].width = 11.89
    ws4.column_dimensions['G'].width = 12.66
    ws4.column_dimensions['H'].width = 9.11
    ws4.column_dimensions['I'].width = 8.0
    ws4.column_dimensions['J'].width = 9.66

    ws4.append(['EmployeeCode', 'LeaveStatus', 'LeaveCode', 'FromDate', 'ToDate', 'IsApproved', 'ApprovedBy', 'Remarks', 'Reason', 'Session'])
    ws4.append([None, None, None, None, None, True, 'Smart', 'test', 'test', None])
    ws4.append([])
    ws4.append([])

    # Row 5 to 8: Yellow merged box A5:C8
    ws4.cell(row=5, column=1, value='Leave status \nNo. of days leave applied\nLeave code\nSL, PL, CL')
    ws4.merge_cells('A5:C8')
    fill_yellow = PatternFill(start_color="FFFF00", end_color="FFFF00", fill_type="solid")
    font_bold_11 = Font(name="Calibri", size=11, bold=True, color="000000")
    border_thin_black = Border(
        left=Side(style='thin', color='000000'),
        right=Side(style='thin', color='000000'),
        top=Side(style='thin', color='000000'),
        bottom=Side(style='thin', color='000000')
    )

    for r_idx in range(5, 9):
        for c_idx in range(1, 4):
            c_cell = ws4.cell(row=r_idx, column=c_idx)
            c_cell.fill = fill_yellow
            c_cell.font = font_bold_11
            c_cell.border = border_thin_black

    # Rows 12 to 15 criteria table
    crit_rows = [
        (12, ['Session', 'Criteria', 'Absent'], True),
        (13, ['Session 1', 'Late login', '0.5 A, 0.25 A'], False),
        (14, ['Session 2', 'Early exit', '0.5 A, 0.25 A'], False),
        (15, ['All', 'Full day Absence', 'Full day absent'], False)
    ]
    for r_num, vals, is_bld in crit_rows:
        for c_idx, val in enumerate(vals, 1):
            cell = ws4.cell(row=r_num, column=c_idx, value=val)
            cell.font = Font(name="Calibri", size=11, bold=is_bld, color="000000")
            cell.border = border_thin_black

    # =========================================================================
    # SHEET 5: Leave rules (Exact official replica)
    # =========================================================================
    ws5 = wb.create_sheet(title="Leave rules")
    ws5.column_dimensions['B'].width = 13.55
    ws5.column_dimensions['C'].width = 103.0

    # Row 2: B2:C2 'Leave allotment /month for an employee'
    ws5.cell(row=2, column=2, value='Leave allotment /month for an employee')
    ws5.merge_cells('B2:C2')
    ws5.cell(row=2, column=2).font = Font(name="Calibri", size=11, bold=True, color="000000")
    ws5.cell(row=2, column=2).alignment = Alignment(horizontal="center", vertical="center")
    ws5.cell(row=2, column=2).border = border_thin_black
    ws5.cell(row=2, column=3).border = border_thin_black

    rules = [
        (3, 'CL', '3 days', False),
        (4, 'PL', 'Less than or equal to 10 days, Max 5 days can be granted. More than 10 days then half of PL can be given.', False),
        (5, 'SL', 'Strictly for sick leaves only (Max 3 days)', False),
        (6, 'Special leave', 'Maximum can be considered based on the leave balance (case to case)', False),
    ]
    for r_num, b_val, c_val, bld in rules:
        cb = ws5.cell(row=r_num, column=2, value=b_val)
        cc = ws5.cell(row=r_num, column=3, value=c_val)
        cb.font = Font(name="Calibri", size=11, bold=bld, color="000000")
        cc.font = Font(name="Calibri", size=11, bold=bld, color="000000")
        cb.border = border_thin_black
        cc.border = border_thin_black

    # Row 8: Merged B8:C8 'Combination'
    ws5.cell(row=8, column=2, value='Combination')
    ws5.merge_cells('B8:C8')
    ws5.cell(row=8, column=2).font = Font(name="Calibri", size=11, bold=True, color="000000")
    ws5.cell(row=8, column=2).alignment = Alignment(horizontal="center", vertical="center")
    ws5.cell(row=8, column=2).border = border_thin_black
    ws5.cell(row=8, column=3).border = border_thin_black

    # Rows 9 & 10: Merged B9:B10 'CL + PL'
    ws5.cell(row=9, column=2, value='CL + PL')
    ws5.cell(row=9, column=3, value='First CL, max 3 days can be granted, then remaining PL can be used.')
    ws5.cell(row=10, column=3, value='If CL is 0, then PL can be used, but not to consider sick leaves')
    ws5.merge_cells('B9:B10')
    ws5.cell(row=9, column=2).font = Font(name="Calibri", size=11, bold=False, color="000000")
    ws5.cell(row=9, column=2).alignment = Alignment(horizontal="center", vertical="center")
    ws5.cell(row=9, column=3).font = Font(name="Calibri", size=11, bold=False, color="000000")
    ws5.cell(row=10, column=3).font = Font(name="Calibri", size=11, bold=True, color="000000")
    ws5.cell(row=9, column=2).border = border_thin_black
    ws5.cell(row=10, column=2).border = border_thin_black
    ws5.cell(row=9, column=3).border = border_thin_black
    ws5.cell(row=10, column=3).border = border_thin_black

    extra_rules = [
        (11, 'SL + PL', 'Allot PL only, sick leaves if applied can be considered (Max 3 days only)', False),
        (12, 'SL', 'Strictly for sick leaves only (Max 3 days), Sick leaves will be mentioned separately / flagged', False),
        (13, 'Special case', "Long leaves, we don't consider combination", False)
    ]
    for r_num, b_val, c_val, bld in extra_rules:
        cb = ws5.cell(row=r_num, column=2, value=b_val)
        cc = ws5.cell(row=r_num, column=3, value=c_val)
        cb.font = Font(name="Calibri", size=11, bold=bld, color="000000")
        cc.font = Font(name="Calibri", size=11, bold=bld, color="000000")
        cb.border = border_thin_black
        cc.border = border_thin_black

    # =========================================================================
    # SHEET 6: Employees (Preserved for compatibility)
    # =========================================================================
    ws6 = wb.create_sheet(title="Employees")
    ws6.append(['Employee Code', 'Employee Name', 'Company', 'Department', 'Designation', 'DOJ', 'Is Active'])
    for eid, emp in sorted(emp_map.items(), key=lambda x: str(x[1]['emp_code'])):
        ws6.append([
            clean_str(emp['emp_code']),
            clean_str(emp['emp_name']),
            clean_str(emp['company_name']),
            clean_str(emp['department']),
            clean_str(emp['designation']),
            emp['doj'],
            emp['is_active']
        ])

    # Explicitly set active sheet to Sheet 1
    wb.active = ws1

    # Determine default output path if not provided
    if not output_path:
        formatted_month = target_month.replace('-', '_')
        output_path = f"Calculations_{formatted_month}.xlsx"

    wb.save(output_path)
    file_size_kb = os.path.getsize(output_path) / 1024
    print(f"\nSUCCESS! Generated exact replica {output_path} ({file_size_kb:.1f} KB)")
    print(f"   Sheets included: {wb.sheetnames}")
    return output_path

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description="Export month attendance from PostgreSQL to Calculations.xlsx format")
    parser.add_argument('--month', type=str, default=None, help="Target month in YYYY-MM format (e.g. 2026-08)")
    parser.add_argument('--output', type=str, default=None, help="Output xlsx filename or path")
    parser.add_argument('--list-months', action='store_true', help="List all available months in the database")

    args = parser.parse_args()

    if args.list_months:
        months = list_available_months()
        print("\nAvailable months in database 'AUTOCRAT ENGINEERS':")
        for m, logs, s_date, e_date in months:
            print(f"  * {m} : {logs:>6} logs ({s_date} to {e_date})")
        sys.exit(0)

    target_month = args.month
    if not target_month:
        months = list_available_months()
        if months:
            target_month = months[-2][0] if len(months) > 1 and months[-1][1] < 5000 else months[-1][0]
            print(f"No month specified. Auto-selected month: {target_month}")
        else:
            print("No months found in database!")
            sys.exit(1)

    export_month_calculations(target_month, args.output)
