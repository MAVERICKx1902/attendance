import pandas as pd
import json
import os
import sys
from datetime import datetime, date

# Explicit candidates prioritizing Latest_Employee.dump_18-09-2026.xlsx
CANDIDATE_PATHS = [
    os.path.join('public', 'Latest_Employee.dump_18-09-2026.xlsx'),
    os.path.join(os.path.dirname(__file__), 'public', 'Latest_Employee.dump_18-09-2026.xlsx'),
    os.path.join(os.path.dirname(__file__), '..', 'Latest_Employee.dump_18-09-2026.xlsx'),
    os.path.join(os.path.dirname(__file__), '..', 'docs', 'resources', 'Latest_Employee.dump_18-09-2026.xlsx'),
    os.path.join('public', 'Latest_Employee_Dump_18-09-26.xlsx'),
    r'D:\A_WORK\excel\OFFICIAL\Latest_Employee_Dump_18-09-26.xlsx',
    os.path.join('public', 'HR Database.xlsx')
]

EXCEL_PATH = None
for p in CANDIDATE_PATHS:
    if os.path.exists(p):
        EXCEL_PATH = os.path.abspath(p)
        break

if not EXCEL_PATH:
    EXCEL_PATH = os.path.abspath(os.path.join('public', 'Latest_Employee.dump_18-09-2026.xlsx'))

OUTPUT_PATH = os.path.join(os.path.dirname(__file__), 'public', 'processed_hr_data.json')
if not os.path.exists(os.path.dirname(OUTPUT_PATH)):
    OUTPUT_PATH = os.path.join('public', 'processed_hr_data.json')

def find_sheet(sheet_names, target_name):
    norm = target_name.lower().replace(' ', '').replace('_', '')
    for s in sheet_names:
        if s.lower().replace(' ', '').replace('_', '') == norm:
            return s
    return None

def clean_date_str(date_val):
    if pd.isna(date_val) or date_val is None or str(date_val).strip() == '':
        return None
    if isinstance(date_val, (pd.Timestamp, datetime, date)):
        return date_val.strftime('%Y-%m-%d')
    try:
        # Handle excel serial numbers like 46283
        val_str = str(date_val).strip()
        if val_str.replace('.', '', 1).isdigit():
            num = float(val_str)
            if 30000 < num < 60000:
                dt = pd.to_datetime('1899-12-30') + pd.to_timedelta(num, unit='D')
                return dt.strftime('%Y-%m-%d')
        dt = pd.to_datetime(val_str)
        return dt.strftime('%Y-%m-%d')
    except Exception:
        s = str(date_val).strip()
        return s[:10] if len(s) >= 10 else None

def process_data():
    if not os.path.exists(EXCEL_PATH):
        print(f"Error: {EXCEL_PATH} not found.")
        sys.exit(1)
        
    print(f"Loading data source explicitly from: {EXCEL_PATH}")
    xls = pd.ExcelFile(EXCEL_PATH)
    print(f"Available sheets: {xls.sheet_names}")
    
    final_data = {
        "employees": [],
        "departments": [],
        "designations": [],
        "leaveBalances": [],
        "attendanceLogs": []
    }
    
    # 0. Departments Mapping
    dept_map = {
        "1": "DefaultDepartment", "2": "01-Cutting", "3": "02-VMC", "4": "03-CNC", "5": "04-WireCutting",
        "6": "05-Conventional", "7": "06-Welding", "8": "07-Quality", "9": "08-Production Planning",
        "10": "09-Fitting", "11": "10-Buffing & Cleaning", "12": "11-Logistics", "13": "12-Stores",
        "14": "13-Engineering", "15": "14-Purchase", "16": "15-Marketing", "17": "16-Accounts",
        "18": "17-Maintenance", "19": "18-Canteen", "20": "19-House Keeping", "21": "20-Admin",
        "22": "21-Transport", "23": "22-HR", "24": "Cutting", "25": "VMC", "26": "CNC",
        "27": "Wire Cutting", "28": "Convention", "29": "Welding", "30": "Quality", "31": "PP",
        "32": "Fitting", "33": "Buffing & Cleaning", "34": "Logistics", "35": "Stores",
        "36": "Engineering", "37": "Purchase", "38": "Marketing", "39": "Accounts",
        "40": "Maintenance", "41": "Canteen", "42": "HK", "43": "Transport", "44": "HR",
        "45": "182-01-Production Planning", "46": "182-02-CNC", "47": "182-03-VMC", "48": "182-04-TMC",
        "49": "182-05-Traub & Grinding", "50": "182-06-Convention", "51": "182-07-Cutting",
        "52": "182-08-Fitting", "53": "182-09-Quality", "54": "182-10-Buffing & Cleaning",
        "55": "182-11-House Keeping", "56": "182-12-Maintenance", "57": "Logistics",
        "58": "03-CNC", "59": "Default", "60": "23-Data Entry", "61": "14-Operations",
        "62": "Security", "63": "Laser Cutting", "64": "263-04-CNC", "65": "Training & Development",
        "66": "23-IT"
    }
    dept_sheet = find_sheet(xls.sheet_names, 'Departments')
    if dept_sheet:
        print(f"Extracting Departments from sheet '{dept_sheet}'...")
        df_dept = pd.read_excel(xls, dept_sheet)
        for _, row in df_dept.iterrows():
            did = str(row.get('DepartmentId', '')).split('.')[0]
            dname = str(row.get('DepartmentFName', ''))
            if did and did != 'nan' and dname and dname != 'nan':
                dept_map[did] = dname

    # 1. Employees (with Status: Working vs. Resigned)
    emp_sheet = find_sheet(xls.sheet_names, 'Employees')
    if emp_sheet:
        print(f"Extracting Employees from sheet '{emp_sheet}'...")
        df_emp = pd.read_excel(xls, emp_sheet)
        df_emp = df_emp.dropna(subset=['EmployeeId'])
        
        working_count = 0
        resigned_count = 0
        
        for _, row in df_emp.iterrows():
            emp_id_raw = str(row.get('EmployeeId', '')).split('.')[0].strip()
            # Filter out malformed address-overflow rows that lack integer EmployeeId
            if not emp_id_raw or emp_id_raw == 'nan' or not emp_id_raw.isdigit():
                continue
            
            dept_id = str(row.get('DepartmentId', '')).split('.')[0]
            dept_name = dept_map.get(dept_id, dept_id) if dept_id and dept_id != 'nan' else 'General'

            # Status property check (Working vs. Resigned)
            raw_status = row.get('Status')
            status_str = str(raw_status).strip() if pd.notna(raw_status) else 'Working'
            if status_str in ['Working', 'Resigned']:
                status_val = status_str
            elif status_str in ['1', '1.0', 'True', 'true']:
                status_val = 'Working'
            elif status_str in ['0', '0.0', 'False', 'false']:
                status_val = 'Resigned'
            else:
                status_val = 'Working'

            if status_val == 'Working':
                working_count += 1
            else:
                resigned_count += 1

            final_data['employees'].append({
                "emp_id": emp_id_raw,
                "emp_code": str(row.get('EmployeeCode', emp_id_raw)).split('.')[0].strip(),
                "emp_name": str(row.get('EmployeeName', 'Unknown')).strip(),
                "department": dept_name,
                "designation": str(row.get('Designation', 'Staff')).strip(),
                "doj": str(row.get('DOJ', ''))[:10] if pd.notna(row.get('DOJ')) else None,
                "status": status_val
            })
            
        print(f"Successfully extracted {len(final_data['employees'])} employees (Working: {working_count}, Resigned: {resigned_count})")

    # 2. Leave Types Mapping
    leave_type_map = {}
    lt_sheet = find_sheet(xls.sheet_names, 'LeaveTypes')
    if lt_sheet:
        df_lt = pd.read_excel(xls, lt_sheet)
        for _, row in df_lt.iterrows():
            lt_id = str(row.get('LeaveTypeId', '')).split('.')[0]
            lt_code = str(row.get('LeaveTypeCode', ''))
            if lt_id and lt_id != 'nan':
                leave_type_map[lt_id] = lt_code.upper()

    # 3. Employee Leave Balances
    leave_sheet_name = find_sheet(xls.sheet_names, 'EmployeeLeave Balance') or find_sheet(xls.sheet_names, 'LeaveBalances')
    if leave_sheet_name:
        print(f"Extracting Leave Balances from '{leave_sheet_name}'...")
        df_leave = pd.read_excel(xls, leave_sheet_name)
        
        emp_leave_dict = {}
        for _, row in df_leave.iterrows():
            emp_id = str(row.get('EmployeeId', '')).split('.')[0].strip()
            if not emp_id or emp_id == 'nan' or not emp_id.isdigit():
                continue
            
            lt_id = str(row.get('LeaveTypeId', '')).split('.')[0]
            lt_code = leave_type_map.get(lt_id, f"L_{lt_id}").lower()
            balance = float(row.get('LeaveBalance', 0)) if pd.notna(row.get('LeaveBalance')) else 0
            
            if emp_id not in emp_leave_dict:
                emp_leave_dict[emp_id] = {"emp_id": emp_id, "pl": 0, "cl": 0, "sl": 0}
            
            key = 'pl' if lt_code == 'pl' else 'cl' if lt_code == 'cl' else 'sl' if lt_code == 'sl' else lt_code
            emp_leave_dict[emp_id][key] = balance
            
        final_data['leaveBalances'] = list(emp_leave_dict.values())

    # 4. Attendance Logs (Timeline Check up to September 18, 2026)
    att_sheet = find_sheet(xls.sheet_names, 'Attendance Logs') or find_sheet(xls.sheet_names, 'AttendanceLogs')
    if att_sheet:
        print(f"Extracting Attendance Logs from sheet '{att_sheet}'...")
        df_att = pd.read_excel(xls, att_sheet)
        print(f"Detected {len(df_att)} raw rows in '{att_sheet}'...")
        
        emp_col = 'EmployeeId' if 'EmployeeId' in df_att.columns else df_att.columns[2]
        date_col = 'AttendanceDate' if 'AttendanceDate' in df_att.columns else df_att.columns[1]
        
        df_att = df_att.dropna(subset=[emp_col, date_col])
        
        min_date = None
        max_date = None
        sept_count = 0
        
        for _, row in df_att.iterrows():
            emp_id = str(row[emp_col]).split('.')[0].strip()
            date_val = row[date_col]
            
            date_str = clean_date_str(date_val)
            if not date_str:
                continue
                
            if min_date is None or date_str < min_date:
                min_date = date_str
            if max_date is None or date_str > max_date:
                max_date = date_str
            if date_str.startswith('2026-09'):
                sept_count += 1
                
            status_val = row.get('DetailedStatusCode', row.get('Status', ''))
            
            final_data['attendanceLogs'].append({
                "emp_id": emp_id,
                "date": date_str,
                "in_time": str(row.get('InTime', ''))[:8],
                "out_time": str(row.get('OutTime', ''))[:8],
                "duration": str(row.get('TotalDurationInHHMM', row.get('DurationHHMM', row.get('Duration', '')))),
                "detailed_status_code": str(status_val),
                "status": str(row.get('StatusCode', status_val)),
                "p1_status": str(row.get('P1Status', '')),
                "p2_status": str(row.get('P2Status', '')),
                "p3_status": str(row.get('P3Status', ''))
            })

        print(f"Successfully extracted {len(final_data['attendanceLogs'])} attendance logs!")
        print(f"Attendance Date Range: {min_date} to {max_date}")
        print(f"September 2026 logs count: {sept_count}")
    else:
        print("Attendance Logs sheet not found!")

    print(f"Saving compiled payload to {OUTPUT_PATH}...")
    with open(OUTPUT_PATH, 'w') as f:
        json.dump(final_data, f, indent=2)
    print("DONE! processed_hr_data.json is updated and ready.")

if __name__ == "__main__":
    process_data()

