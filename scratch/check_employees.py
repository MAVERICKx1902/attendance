import openpyxl
import psycopg2

file_path = r"c:\Users\Mervin\Downloads\October_Attendance_Log.xlsx"
wb = openpyxl.load_workbook(file_path, read_only=True)
sheet = wb["Sheet1"]

header = [c for c in next(sheet.iter_rows(values_only=True))]
h_map = {name: i for i, name in enumerate(header)}

excel_emps = {}
for r in sheet.iter_rows(values_only=True):
    ec = r[h_map["EmployeeCode"]]
    en = r[h_map["EmployeeName"]]
    if ec != "EmployeeCode" and ec is not None:
        excel_emps[str(ec).strip()] = en

print(f"Total distinct EmployeeCodes in Excel: {len(excel_emps)}")

# Check in AUTOCRAT ENGINEERS
conn = psycopg2.connect(host="localhost", port=5432, dbname="AUTOCRAT ENGINEERS", user="postgres", password="12345")
cur = conn.cursor()
cur.execute("SELECT employee_code, employee_name, employee_id FROM employees;")
db_emps = {str(r[0]).strip(): (r[1], r[2]) for r in cur.fetchall() if r[0] is not None}
conn.close()

print(f"Total employees in AUTOCRAT ENGINEERS: {len(db_emps)}")

matched = {ec: name for ec, name in excel_emps.items() if ec in db_emps}
missing = {ec: name for ec, name in excel_emps.items() if ec not in db_emps}
print(f"Matched EmployeeCodes: {len(matched)}")
print(f"Missing EmployeeCodes: {len(missing)}")
if missing:
    print("Sample missing:", list(missing.items())[:10])
