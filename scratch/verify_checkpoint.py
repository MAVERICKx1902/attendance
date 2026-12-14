import pandas as pd

excel_path = 'docs/resources/HR Database copy.xlsx'
xls = pd.ExcelFile(excel_path)
print('Sheet names:', xls.sheet_names)

emp_df = pd.read_excel(excel_path, sheet_name='Employees')
dept_df = pd.read_excel(excel_path, sheet_name='Departments')
desig_df = pd.read_excel(excel_path, sheet_name='Designations')
att_df = pd.read_excel(excel_path, sheet_name='AttendanceLogs')

dept_map = dict(zip(dept_df['DepartmentId'].astype(str), dept_df['DepartmentFName']))
desig_map = dict(zip(desig_df['DesignationId'].astype(str), desig_df['DesignationsName']))

print('\n--- Department Map sample ---')
for k in list(dept_map.keys())[:10]:
    print(f'DeptId {k} -> {dept_map[k]}')

print('\n--- Employees matching 1009 or 1011 ---')
e1009 = emp_df[(emp_df['EmployeeCode'].astype(str) == '1009') | (emp_df['EmployeeId'].astype(str) == '1009')]
e1011 = emp_df[(emp_df['EmployeeCode'].astype(str) == '1011') | (emp_df['EmployeeId'].astype(str) == '1011')]

print('1009 Details:')
for _, r in e1009.iterrows():
    d_name = dept_map.get(str(r['DepartmentId']), str(r['DepartmentId']))
    des_name = desig_map.get(str(r['Designation']), str(r['Designation']))
    print(f"  Name: {r['EmployeeName']}, EmpId: {r['EmployeeId']}, EmpCode: {r['EmployeeCode']}, DeptId: {r['DepartmentId']} -> '{d_name}', Designation: {r['Designation']} -> '{des_name}'")

print('1011 Details:')
for _, r in e1011.iterrows():
    d_name = dept_map.get(str(r['DepartmentId']), str(r['DepartmentId']))
    des_name = desig_map.get(str(r['Designation']), str(r['Designation']))
    print(f"  Name: {r['EmployeeName']}, EmpId: {r['EmployeeId']}, EmpCode: {r['EmployeeCode']}, DeptId: {r['DepartmentId']} -> '{d_name}', Designation: {r['Designation']} -> '{des_name}'")

print('\n--- Attendance Logs for HEMANT JENA in July 2026 ---')
att_df['AttDateStr'] = pd.to_datetime(att_df['AttendanceDate']).dt.strftime('%Y-%m-%d')
hemant_ids = e1009['EmployeeId'].tolist()
hemant_att = att_df[(att_df['EmployeeId'].isin(hemant_ids)) | (att_df['EmployeeId'].astype(str) == '1009')]
july_att = hemant_att[hemant_att['AttDateStr'].str.startswith('2026-07')]

target_dates = ['2026-07-07', '2026-07-14', '2026-07-20', '2026-07-27', '2026-07-28']
print(july_att[july_att['AttDateStr'].isin(target_dates)][['AttDateStr', 'StatusCode', 'DetailedStatusCode', 'InTime', 'OutTime', 'DurationHHMM']].to_string())

def resolve_display_status(code):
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

print('\n--- Mapped status verification for July 2026 Target Dates ---')
for td in target_dates:
    matched = july_att[july_att['AttDateStr'] == td]
    if not matched.empty:
        raw_code = matched['DetailedStatusCode'].values[0]
        mapped = resolve_display_status(raw_code)
        print(f"  {td}: Raw DetailedStatusCode = '{raw_code}' ==> Mapped = '{mapped}'")
    else:
        print(f"  {td}: No record found")
