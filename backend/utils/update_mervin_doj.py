import os
import sys
import json
from datetime import datetime
import pandas as pd

sys.path.insert(0, '.')
import database

print("--- Updating Mervin's Date of Joining (DOJ) to 2026-08-18 ---")

mervin_emp_id = '212230030'
new_doj = '2026-08-18'

# 1. Update PostgreSQL Database
conn, db_type = database.get_connection()
cursor = conn.cursor()

if db_type == 'postgresql':
    # Update employee table
    cursor.execute("""
        UPDATE employees 
        SET joining_date = %s 
        WHERE emp_id = %s OR LOWER(emp_name) LIKE '%%mervin%%';
    """, (new_doj, mervin_emp_id))
    print(f"Updated PostgreSQL employees table for Mervin (DOJ = {new_doj}).")

    # Update daily_attendance_summary status to '-' for dates prior to 2026-08-18
    cursor.execute("""
        UPDATE daily_attendance_summary 
        SET status = '-' 
        WHERE (emp_id = %s OR emp_id IN (SELECT emp_id FROM employees WHERE LOWER(emp_name) LIKE '%%mervin%%'))
        AND attendance_date < %s;
    """, (mervin_emp_id, new_doj))
    print("Updated PostgreSQL daily_attendance_summary statuses prior to 2026-08-18 to '-'.")
    conn.commit()

conn.close()

# 2. Update Excel Files (calculations.xlsx and HR Database.xlsx)
base_dir = os.path.abspath(os.path.dirname(__file__))

for fname in ['calculations.xlsx', 'HR Database.xlsx']:
    fpath = os.path.join(base_dir, fname)
    if not os.path.exists(fpath):
        continue

    try:
        xls = pd.ExcelFile(fpath, engine='openpyxl')
        sheet_data = {}
        for s in xls.sheet_names:
            df = pd.read_excel(xls, sheet_name=s)
            
            if s in ['Employees', 'employees']:
                # Update DOJ column
                m_mask = df['Employee Code'].astype(str).str.contains(mervin_emp_id) | df['Employee Name'].astype(str).str.lower().str.contains('mervin')
                if 'DOJ' in df.columns:
                    df.loc[m_mask, 'DOJ'] = new_doj
                if 'Date of Joining' in df.columns:
                    df.loc[m_mask, 'Date of Joining'] = new_doj
                    
            elif s in ['Attendance Export logs', 'attendancelogs', 'Logs']:
                # Update DOJ column & set Att Status to '-' before 2026-08-18
                m_mask = df['Employee Code'].astype(str).str.contains(mervin_emp_id) | df['Employee Name'].astype(str).str.lower().str.contains('mervin')
                if 'DOJ' in df.columns:
                    df.loc[m_mask, 'DOJ'] = new_doj
                    
                if 'Attendance Date' in df.columns:
                    pre_doj_mask = m_mask & (pd.to_datetime(df['Attendance Date']).dt.strftime('%Y-%m-%d') < new_doj)
                    if 'Att Status' in df.columns:
                        df.loc[pre_doj_mask, 'Att Status'] = '-'
                    if 'Status Code' in df.columns:
                        df.loc[pre_doj_mask, 'Status Code'] = '-'
                    if 'In Time' in df.columns:
                        df.loc[pre_doj_mask, 'In Time'] = ''
                    if 'Out Time' in df.columns:
                        df.loc[pre_doj_mask, 'Out Time'] = ''
                        
            sheet_data[s] = df

        with pd.ExcelWriter(fpath, engine='openpyxl') as writer:
            for s, df_sheet in sheet_data.items():
                df_sheet.to_excel(writer, sheet_name=s, index=False)
        print(f"Updated Mervin's DOJ to {new_doj} in {fname}.")
    except Exception as e:
        print(f"Error updating {fname}: {e}")

# 3. Export fresh db_attendance.json
matrix_res = database.fetch_db_attendance_matrix()
json_path = os.path.join(base_dir, 'frontend', 'public', 'db_attendance.json')
with open(json_path, 'w') as f:
    json.dump(matrix_res, f, indent=2)

print(f"Exported updated matrix to {json_path}.")

# Check Mervin's row in matrix_res
mervin_matrix = next((r for r in matrix_res['matrix'] if 'MERVIN' in r['emp_name'].upper() or r['emp_id'] == mervin_emp_id), None)
if mervin_matrix:
    aug_dates = [d for d in matrix_res['allDates'] if d.startswith('2026-08')]
    print("\n--- Mervin's August 2026 Attendance Statuses ---")
    for d in aug_dates:
        print(f"{d} (Day {d[-2:]}): {mervin_matrix.get(d, 'N/A')}")
