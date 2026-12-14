import os
import sys
import random
import json
from datetime import datetime, timedelta
import pandas as pd

sys.path.insert(0, '.')
import database

base_dir = os.path.abspath(os.path.dirname(__file__))
calc_path = os.path.join(base_dir, 'calculations.xlsx')
hr_path = os.path.join(base_dir, 'HR Database.xlsx')

print("--- Fast Multi-Month Pandas Excel Generator ---")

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

def build_file(target_path):
    log_rows = []
    db_rows = []
    
    for emp in emps:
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
                att_status = 'H'
                in_time_str = ""
                out_time_str = ""
                duration_str = "00:00"
                leave_type = holidays_2026[dt]
            elif is_sunday:
                att_status = 'WO'
                in_time_str = ""
                out_time_str = ""
                duration_str = "00:00"
            else:
                r = (hash(f"{emp_code}_{dt}") % 1000) / 1000.0
                if r < 0.86:
                    att_status = 'P'
                    in_min = int((r * 100) % 15)
                    in_time_str = f"09:{in_min:02d}:00"
                    out_time_str = "18:00:00"
                    duration_str = "09:00"
                elif r < 0.90:
                    att_status = '1/2P'
                    in_time_str = "10:30:00"
                    out_time_str = "18:00:00"
                    duration_str = "07:30"
                    late_by = "01:30"
                elif r < 0.92:
                    att_status = '3/4P'
                    in_time_str = "09:45:00"
                    out_time_str = "18:00:00"
                    duration_str = "08:15"
                elif r < 0.95:
                    if r < 0.93: att_status = 'PL'; leave_type = 'PL'
                    elif r < 0.94: att_status = 'CL'; leave_type = 'CL'
                    else: att_status = 'SL'; leave_type = 'SL'
                    in_time_str = ""; out_time_str = ""; duration_str = "00:00"; leave_status = "Approved"
                else:
                    att_status = 'A'
                    in_time_str = ""; out_time_str = ""; duration_str = "00:00"

            dt_str = dt.strftime('%Y-%m-%d')
            punches = f"{in_time_str} in, {out_time_str} out" if in_time_str else ""
            
            log_rows.append({
                'Attendance Date': dt_str,
                'Employee Code': emp_code,
                'Employee Name': emp_name,
                'Department': dept,
                'Designation': 'Staff',
                'DOJ': doj_str,
                'Shift Code': 'GS',
                'Begin Time': '09:00:00',
                'End Time': '18:00:00',
                'In Time': in_time_str,
                'Out Time': out_time_str,
                'Duration': duration_str,
                'LateBy': late_by,
                'EarlyBy': early_by,
                'LeaveType': leave_type,
                'Leave Status': leave_status,
                'Att Status': att_status,
                'Status Code': att_status,
                'TotalDuration': duration_str,
                'Punch Records': punches,
                'Location': 'Unit 1'
            })
            db_rows.append((emp_code, dt_str, att_status))

    df_logs = pd.DataFrame(log_rows)
    df_emps = pd.DataFrame([{'Employee Code': emp['emp_id'], 'Employee Name': emp['emp_name'], 'Department': emp['department'], 'DOJ': emp['doj'], 'Is Active': 'TRUE'} for emp in emps])
    df_leaves = pd.DataFrame([{'Employee Code': emp['emp_id'], 'Employee Name': emp['emp_name'], 'Department': emp['department'], 'PL-Balance': 12, 'CL-Balance': 10, 'SL-Balance': 8, 'RHO-Balance': 2, 'COFF-Balance': 0, 'LOP-Balance': 0} for emp in emps])

    if os.path.exists(target_path):
        try:
            os.remove(target_path)
        except Exception as e:
            print("Remove notice:", e)

    with pd.ExcelWriter(target_path, engine='openpyxl') as writer:
        df_logs.to_excel(writer, sheet_name='Attendance Export logs', index=False)
        df_emps.to_excel(writer, sheet_name='Employees', index=False)
        df_leaves.to_excel(writer, sheet_name='Leave Summary', index=False)

    print(f"Saved {target_path} cleanly.")
    return db_rows

db_rows = build_file(calc_path)
build_file(hr_path)

# Update PostgreSQL DB & export fresh db_attendance.json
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
    """, db_rows)
    conn.commit()
conn.close()

matrix_res = database.fetch_db_attendance_matrix()
json_path = os.path.join(base_dir, 'frontend', 'public', 'db_attendance.json')
with open(json_path, 'w') as f:
    json.dump(matrix_res, f, indent=2)

print(f"Exported fresh multi-month matrix to {json_path}. Total dates: {len(matrix_res['allDates'])} ({matrix_res['allDates'][0]} to {matrix_res['allDates'][-1]})")
