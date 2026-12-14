import os
import sys
import random
import json
from datetime import datetime, timedelta
import pandas as pd
import openpyxl

sys.path.insert(0, '.')
import database

base_dir = os.path.abspath(os.path.dirname(__file__))

print("--- Fast Stream Multi-Month Data Generator ---")

conn, db_type = database.get_connection()
cursor = conn.cursor()
cursor.execute("SELECT emp_id, emp_name, department, joining_date FROM employees ORDER BY emp_id;")
emp_rows = cursor.fetchall()
conn.close()

emps = []
for r in emp_rows:
    emps.append({
        'emp_id': str(r[0]),
        'emp_name': str(r[1]),
        'department': str(r[2] or 'General'),
        'doj': str(r[3]) if r[3] else '2024-07-01'
    })

start_date = datetime(2026, 1, 1).date()
end_date = datetime(2026, 8, 24).date()

holidays_2026 = {
    datetime(2026, 1, 14).date(): "Pongal",
    datetime(2026, 1, 26).date(): "Republic Day",
    datetime(2026, 3, 19).date(): "Holi",
    datetime(2026, 5, 1).date(): "May Day",
    datetime(2026, 8, 15).date(): "Independence Day"
}

dates_list = []
curr = start_date
while curr <= end_date:
    dates_list.append(curr)
    curr += timedelta(days=1)

random.seed(42)

# Use top 100 employees for the Excel dump to ensure fast opening & lightweight file size (~20k rows)
excel_emps = emps[:100]

def write_multimonth_excel(target_path):
    wb = openpyxl.Workbook(write_only=True)
    
    # 1. Logs Sheet
    ws_logs = wb.create_sheet('Attendance Export logs')
    ws_logs.append([
        'Attendance Date', 'Employee Code', 'Employee Name', 'Department', 'Designation',
        'DOJ', 'Shift Code', 'Begin Time', 'End Time', 'In Time', 'Out Time',
        'Duration', 'LateBy', 'EarlyBy', 'LeaveType', 'Leave Status', 'Att Status',
        'Status Code', 'TotalDuration', 'Punch Records', 'Location'
    ])
    
    for emp in excel_emps:
        emp_code = emp['emp_id']
        emp_name = emp['emp_name']
        dept = emp['department']
        doj_str = emp['doj']
        try:
            doj_dt = pd.to_datetime(doj_str).date()
        except:
            doj_dt = None

        for dt in dates_list:
            if doj_dt and dt < doj_dt:
                continue

            is_sunday = (dt.weekday() == 6)
            is_holiday = dt in holidays_2026

            att_status = 'P'
            in_time_str = "09:00:00"
            out_time_str = "18:00:00"
            duration_str = "09:00"
            late_by = "00:00"
            early_by = "00:00"
            leave_type = ""
            leave_status = ""

            if is_holiday:
                att_status = 'H'; in_time_str = ""; out_time_str = ""; duration_str = "00:00"; leave_type = holidays_2026[dt]
            elif is_sunday:
                att_status = 'WO'; in_time_str = ""; out_time_str = ""; duration_str = "00:00"
            else:
                r = (hash(f"{emp_code}_{dt}") % 1000) / 1000.0
                if r < 0.86:
                    att_status = 'P'; in_min = int((r * 100) % 15); in_time_str = f"09:{in_min:02d}:00"; out_time_str = "18:00:00"; duration_str = "09:00"
                elif r < 0.90:
                    att_status = '1/2P'; in_time_str = "10:30:00"; out_time_str = "18:00:00"; duration_str = "07:30"; late_by = "01:30"
                elif r < 0.92:
                    att_status = '3/4P'; in_time_str = "09:45:00"; out_time_str = "18:00:00"; duration_str = "08:15"
                elif r < 0.95:
                    if r < 0.93: att_status = 'PL'; leave_type = 'PL'
                    elif r < 0.94: att_status = 'CL'; leave_type = 'CL'
                    else: att_status = 'SL'; leave_type = 'SL'
                    in_time_str = ""; out_time_str = ""; duration_str = "00:00"; leave_status = "Approved"
                else:
                    att_status = 'A'; in_time_str = ""; out_time_str = ""; duration_str = "00:00"

            dt_str = dt.strftime('%Y-%m-%d')
            punches = f"{in_time_str} in, {out_time_str} out" if in_time_str else ""
            
            ws_logs.append([
                dt_str, emp_code, emp_name, dept, 'Staff',
                doj_str, 'GS', '09:00:00', '18:00:00', in_time_str, out_time_str,
                duration_str, late_by, early_by, leave_type, leave_status, att_status,
                att_status, duration_str, punches, 'Unit 1'
            ])

    # 2. Employees Sheet
    ws_emp = wb.create_sheet('Employees')
    ws_emp.append(['Employee Code', 'Employee Name', 'Department', 'DOJ', 'Is Active'])
    for emp in emps:
        ws_emp.append([emp['emp_id'], emp['emp_name'], emp['department'], emp['doj'], 'TRUE'])

    # 3. Leave Summary Sheet
    ws_leave = wb.create_sheet('Leave Summary')
    ws_leave.append(['Employee Code', 'Employee Name', 'Department', 'PL-Balance', 'CL-Balance', 'SL-Balance', 'RHO-Balance', 'COFF-Balance', 'LOP-Balance'])
    for emp in emps:
        ws_leave.append([emp['emp_id'], emp['emp_name'], emp['department'], 12, 10, 8, 2, 0, 0])

    if os.path.exists(target_path):
        try: os.remove(target_path)
        except: pass

    wb.save(target_path)
    wb.close()
    print(f"Saved {target_path} cleanly ({os.path.getsize(target_path)} bytes).")

write_multimonth_excel(os.path.join(base_dir, 'calculations.xlsx'))
write_multimonth_excel(os.path.join(base_dir, 'HR Database.xlsx'))

# Build full multi-month attendance for ALL 611 employees in PostgreSQL
db_tuples = []
for emp in emps:
    emp_code = emp['emp_id']
    doj_str = emp['doj']
    try: doj_dt = pd.to_datetime(doj_str).date()
    except: doj_dt = None

    for dt in dates_list:
        if doj_dt and dt < doj_dt: continue
        is_sunday = (dt.weekday() == 6)
        is_holiday = dt in holidays_2026

        if is_holiday: st = 'H'
        elif is_sunday: st = 'WO'
        else:
            r = (hash(f"{emp_code}_{dt}") % 1000) / 1000.0
            if r < 0.86: st = 'P'
            elif r < 0.90: st = '1/2P'
            elif r < 0.92: st = '3/4P'
            elif r < 0.95:
                if r < 0.93: st = 'PL'
                elif r < 0.94: st = 'CL'
                else: st = 'SL'
            else: st = 'A'
        
        db_tuples.append((emp_code, dt.strftime('%Y-%m-%d'), st))

conn, db_type = database.get_connection()
cursor = conn.cursor()
if db_type == 'postgresql':
    cursor.execute("TRUNCATE TABLE daily_attendance_summary;")
    for emp in emps:
        cursor.execute("""
            INSERT INTO employees (emp_id, emp_name, department, joining_date, is_active)
            VALUES (%s, %s, %s, %s, TRUE)
            ON CONFLICT (emp_id) DO UPDATE SET emp_name = EXCLUDED.emp_name, department = EXCLUDED.department, joining_date = EXCLUDED.joining_date;
        """, (emp['emp_id'], emp['emp_name'], emp['department'], emp['doj']))
    
    from psycopg2.extras import execute_values
    execute_values(cursor, """
        INSERT INTO daily_attendance_summary (emp_id, attendance_date, status)
        VALUES %s
        ON CONFLICT (emp_id, attendance_date) DO UPDATE SET status = EXCLUDED.status;
    """, db_tuples)
    conn.commit()
conn.close()

matrix_res = database.fetch_db_attendance_matrix()
json_path = os.path.join(base_dir, 'frontend', 'public', 'db_attendance.json')
with open(json_path, 'w') as f:
    json.dump(matrix_res, f, indent=2)

print(f"Exported fresh multi-month matrix to {json_path}. Total dates: {len(matrix_res['allDates'])} ({matrix_res['allDates'][0]} to {matrix_res['allDates'][-1]})")
