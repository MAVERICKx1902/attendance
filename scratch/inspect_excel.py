import openpyxl
from collections import Counter

file_path = r"c:\Users\Mervin\Downloads\October_Attendance_Log.xlsx"
wb = openpyxl.load_workbook(file_path, read_only=True)
sheet = wb["Sheet1"]

header = None
rows = []
for i, r in enumerate(sheet.iter_rows(values_only=True)):
    if i == 0:
        header = r
    else:
        if any(cell is not None for cell in r):
            rows.append(r)

print(f"Total data rows in Sheet1: {len(rows)}")
header_map = {col_name: idx for idx, col_name in enumerate(header)}

required_fields = [
    "EmployeeCode", "EmployeeName", "AttendanceDate",
    "InTime", "OutTime", "Duration", "TotalDuration",
    "Status", "DetailedStatus", "LateBy", "EarlyBy"
]

print("Field presence check:")
for f in required_fields:
    print(f"  {f}: index {header_map.get(f)}")

# Check types and samples
emp_codes = set()
dates = set()
key_pairs = []

for r in rows:
    ec = r[header_map["EmployeeCode"]]
    ad = r[header_map["AttendanceDate"]]
    emp_codes.add(ec)
    dates.add(ad)
    key_pairs.append((ec, ad))

print(f"Unique EmployeeCodes: {len(emp_codes)}")
print(f"Unique AttendanceDates: {len(dates)}")
print(f"Min date: {min(dates)}, Max date: {max(dates)}")

pair_counts = Counter(key_pairs)
dups = {k: v for k, v in pair_counts.items() if v > 1}
print(f"Duplicate (EmployeeCode, AttendanceDate) pairs: {len(dups)}")
if dups:
    print("Sample duplicates:", list(dups.items())[:5])

# Print sample first 3 rows for required fields
print("\nSample records (first 3):")
for r in rows[:3]:
    rec = {f: r[header_map[f]] for f in required_fields}
    print(rec)
