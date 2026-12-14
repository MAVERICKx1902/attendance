import openpyxl

wb = openpyxl.load_workbook('docs/resources/HR Database copy.xlsx', read_only=True)
att_ws = wb['AttendanceLogs']
att_headers = [cell for cell in next(att_ws.iter_rows(values_only=True))]

att_empid_idx = att_headers.index('EmployeeId')
att_date_idx = att_headers.index('AttendanceDate')
att_det_code_idx = att_headers.index('DetailedStatusCode')

july_7_cl = set()
july_14_h = set()
july_20_half = set()
july_27_threequarter = set()

for row in att_ws.iter_rows(min_row=2, values_only=True):
    dt_val = str(row[att_date_idx] or '').split(' ')[0]
    if dt_val.startswith('2026-07'):
        eid = str(row[att_empid_idx] or '')
        code = str(row[att_det_code_idx] or '')
        if dt_val == '2026-07-07' and 'CL' in code:
            july_7_cl.add(eid)
        elif dt_val == '2026-07-14' and ('HO' in code or 'H' in code):
            july_14_h.add(eid)
        elif dt_val == '2026-07-20' and ('½' in code or '1/2' in code):
            july_20_half.add(eid)
        elif dt_val == '2026-07-27' and ('¾' in code or '3/4' in code or '¼' in code):
            july_27_threequarter.add(eid)

wb.close()

common = july_7_cl.intersection(july_14_h).intersection(july_20_half).intersection(july_27_threequarter)
print("Employees matching July 7 CL, July 14 H, July 20 Half, July 27 3/4P:", common)

# Let's check employee info for these IDs from Employees sheet
wb2 = openpyxl.load_workbook('docs/resources/HR Database copy.xlsx', read_only=True)
emp_ws = wb2['Employees']
emp_headers = [cell for cell in next(emp_ws.iter_rows(values_only=True))]
emp_code_idx = emp_headers.index('EmployeeCode')
emp_name_idx = emp_headers.index('EmployeeName')
emp_id_idx = emp_headers.index('EmployeeId')

for row in emp_ws.iter_rows(min_row=2, values_only=True):
    eid = str(row[emp_id_idx] or '')
    code = str(row[emp_code_idx] or '')
    name = str(row[emp_name_idx] or '')
    if eid in common or code in common or eid == '1009' or code == '1009':
        print(f"Matched Employee: EmpId={eid}, EmpCode={code}, Name={name}")

wb2.close()
