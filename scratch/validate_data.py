import openpyxl
from datetime import datetime, date, time

file_path = r"c:\Users\Mervin\Downloads\October_Attendance_Log.xlsx"
wb = openpyxl.load_workbook(file_path, read_only=True)
sheet = wb["Sheet1"]

header = [c for c in next(sheet.iter_rows(values_only=True))]
h_map = {name: i for i, name in enumerate(header)}

fields = [
    "EmployeeCode", "EmployeeName", "AttendanceDate",
    "InTime", "OutTime", "Duration", "TotalDuration",
    "Status", "DetailedStatus", "LateBy", "EarlyBy"
]

errors = []
rows_count = 0

for row_idx, r in enumerate(sheet.iter_rows(values_only=True), start=2):
    if not any(r):
        continue
    rows_count += 1
    ec = r[h_map["EmployeeCode"]]
    en = r[h_map["EmployeeName"]]
    ad = r[h_map["AttendanceDate"]]
    it = r[h_map["InTime"]]
    ot = r[h_map["OutTime"]]
    dur = r[h_map["Duration"]]
    tdur = r[h_map["TotalDuration"]]
    st = r[h_map["Status"]]
    dst = r[h_map["DetailedStatus"]]
    late = r[h_map["LateBy"]]
    early = r[h_map["EarlyBy"]]

    if ec is None:
        errors.append((row_idx, "Missing EmployeeCode"))
    if ad is None:
        errors.append((row_idx, "Missing AttendanceDate"))

print(f"Total processed rows: {rows_count}")
print(f"Errors found: {len(errors)}")
if errors:
    print("Sample errors:", errors[:5])

# Check sample values of time fields
print("Sample InTime types and values:")
sample_in_times = set()
for r in sheet.iter_rows(values_only=True):
    val = r[h_map["InTime"]]
    if val != "InTime":
        sample_in_times.add((type(val).__name__, str(val)))
        if len(sample_in_times) >= 10:
            break
print(sample_in_times)
