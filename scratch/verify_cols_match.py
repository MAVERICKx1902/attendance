import psycopg2
import openpyxl
import re

conn = psycopg2.connect(host='localhost', port=5432, user='postgres', password='12345', dbname='AUTOCRAT ENGINEERS')
cur = conn.cursor()

# Get columns from DB
cur.execute("""
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'attendance_logs'
    ORDER BY ordinal_position;
""")
db_cols = {r[0]: r[1] for r in cur.fetchall()}
print(f"PostgreSQL attendance_logs column count: {len(db_cols)}")

# Get header from Excel
wb = openpyxl.load_workbook(r'd:\attendance\attendance\Latest_Employee.dump_18-09-2026.xlsx', read_only=True)
sheet = wb['Attendance Logs']
header = next(sheet.iter_rows(values_only=True))
print(f"Excel Attendance Logs header column count: {len(header)}")

def to_snake(name):
    name = name.strip().replace(" ", "_").replace("-", "_")
    s1 = re.sub(r'(.)([A-Z][a-z]+)', r'\1_\2', name)
    s2 = re.sub(r'([a-z0-9])([A-Z])', r'\1_\2', s1)
    s2 = re.sub(r'_+', '_', s2)
    return s2.lower()

matched = 0
unmatched = []
for h in header:
    col = to_snake(h)
    if col in db_cols:
        matched += 1
    else:
        unmatched.append((h, col))

print(f"Matched columns: {matched} / {len(header)}")
if unmatched:
    print("Unmatched columns:", unmatched)
else:
    print("All columns matched perfectly!")

conn.close()
