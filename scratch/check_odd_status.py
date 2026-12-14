import openpyxl

wb = openpyxl.load_workbook(r'D:\A_WORK\excel\OFFICIAL\Latest_Employee_Dump_18-09-26.xlsx', read_only=True)
emp_sheet = wb['Employees']
rows = emp_sheet.iter_rows(values_only=True)
header = next(rows)
status_idx = header.index('Status')
emp_id_idx = header.index('EmployeeId')
emp_name_idx = header.index('EmployeeName')
custom_status_idx = header.index('Custom_Status') if 'Custom_Status' in header else -1
record_status_idx = header.index('RecordStatus') if 'RecordStatus' in header else -1

print("Header Status index:", status_idx)
print("Custom_Status index:", custom_status_idx)
print("RecordStatus index:", record_status_idx)

odd_records = []
for r in rows:
    st = r[status_idx]
    if st not in ('Working', 'Resigned'):
        odd_records.append({
            'id': r[emp_id_idx],
            'name': r[emp_name_idx],
            'status': st,
            'custom_status': r[custom_status_idx] if custom_status_idx != -1 else None,
            'record_status': r[record_status_idx] if record_status_idx != -1 else None
        })

print(f"Odd records count: {len(odd_records)}")
for rec in odd_records:
    print(rec)
