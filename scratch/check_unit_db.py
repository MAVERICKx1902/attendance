import psycopg2
from export_month_to_calculations import DB_CONFIG

conn = psycopg2.connect(**DB_CONFIG)
cur = conn.cursor()

sample_codes = {
    'Plot 182': ['1012', '1064', '212140013'],
    'Plot 21 & 22': ['1009', '1011', '1015'],
    'Plot 263(D)': ['1025', '1032', '263170003'],
    'SVJ HR': ['240102', '240104', '240118']
}

for unit, codes in sample_codes.items():
    cur.execute('''
        SELECT e.employee_code, e.employee_name, e.location, loc.location_name, d.department_f_name
        FROM employees e
        LEFT JOIN locations loc ON e.location = loc.location_id
        LEFT JOIN departments d ON e.department_id = d.department_id
        WHERE e.employee_code IN %s
    ''', (tuple(codes),))
    print(f"\n--- Database fields for {unit} ---")
    for r in cur.fetchall():
        print(f"  Code: {r[0]}, Name: {r[1]}, loc_id: {r[2]}, loc_name: {r[3]}, dept: {r[4]}")

conn.close()
