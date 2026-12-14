import openpyxl

wb = openpyxl.load_workbook('docs/resources/HR Database copy.xlsx', read_only=True)

# 1. Departments sheet
dept_ws = wb['Departments']
dept_headers = [cell for cell in next(dept_ws.iter_rows(values_only=True))]
print("Departments headers:", dept_headers)
dept_id_idx = dept_headers.index('DepartmentId')
dept_fname_idx = dept_headers.index('DepartmentFName')

dept_map = {}
for row in dept_ws.iter_rows(min_row=2, values_only=True):
    if row[dept_id_idx] is not None:
        dept_map[str(row[dept_id_idx])] = str(row[dept_fname_idx] or '')

print("Dept 62 ->", dept_map.get('62'))
print("Dept 66 ->", dept_map.get('66'))

# 2. Employees sheet
emp_ws = wb['Employees']
emp_headers = [cell for cell in next(emp_ws.iter_rows(values_only=True))]
emp_code_idx = emp_headers.index('EmployeeCode')
emp_name_idx = emp_headers.index('EmployeeName')
emp_id_idx = emp_headers.index('EmployeeId')
emp_dept_idx = emp_headers.index('DepartmentId')
emp_doj_idx = emp_headers.index('DOJ')

hemant_id = None
for row in emp_ws.iter_rows(min_row=2, values_only=True):
    code = str(row[emp_code_idx] or '')
    name = str(row[emp_name_idx] or '')
    if code == '1009' or 'HEMANT' in name.upper():
        hemant_id = str(row[emp_id_idx])
        dept_id = str(row[emp_dept_idx])
        dept_name = dept_map.get(dept_id, 'N/A')
        print(f"HEMANT JENA Found: EmpCode={code}, EmpId={hemant_id}, Name={name}, DeptId={dept_id} -> {dept_name}, DOJ={row[emp_doj_idx]}")

# 3. AttendanceLogs sheet
att_ws = wb['AttendanceLogs']
att_headers = [cell for cell in next(att_ws.iter_rows(values_only=True))]
att_empid_idx = att_headers.index('EmployeeId')
att_date_idx = att_headers.index('AttendanceDate')
att_det_code_idx = att_headers.index('DetailedStatusCode')
att_intime_idx = att_headers.index('InTime')
att_outtime_idx = att_headers.index('OutTime')
att_dur_idx = att_headers.index('DurationHHMM')

def resolve(code):
    c = str(code or '').strip()
    if not c: return 'A'
    if c in ['WO', 'WOA']: return 'WO'
    if c in ['HO', 'HOA']: return 'H'
    if c in ['L(CL)', 'ALD(CL)']: return 'CL'
    if c in ['L(PL)', 'ALD(PL)']: return 'PL'
    if c in ['L(SL)', 'ALD(SL)']: return 'SL'
    if '¾' in c or '3/4' in c or '¼' in c: return '3/4P'
    if '½' in c or '1/2' in c or c.startswith('½P') or c.startswith('½PLD'): return '1/2P'
    if c == 'P': return 'P'
    if c in ['A', 'ALD']: return 'A'
    return 'A'

target_dates = ['2026-07-07', '2026-07-14', '2026-07-20', '2026-07-27', '2026-07-28']
print("\nJuly 2026 Checkpoint Logs for HEMANT JENA:")
for row in att_ws.iter_rows(min_row=2, values_only=True):
    eid = str(row[att_empid_idx] or '')
    if eid == hemant_id or eid == '1009':
        dt_val = str(row[att_date_idx] or '').split(' ')[0]
        if dt_val in target_dates:
            det_code = str(row[att_det_code_idx] or '')
            mapped = resolve(det_code)
            in_t = str(row[att_intime_idx] or '')
            out_t = str(row[att_outtime_idx] or '')
            dur = str(row[att_dur_idx] or '')
            print(f"  Date: {dt_val} | DetailedStatusCode: '{det_code}' => Mapped Status: '{mapped}' | In: {in_t} | Out: {out_t} | Dur: {dur}")

wb.close()
