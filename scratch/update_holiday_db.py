import psycopg2

conn = psycopg2.connect(
    host="localhost",
    port=5432,
    dbname="AUTOCRAT ENGINEERS",
    user="postgres",
    password="12345"
)
cur = conn.cursor()

# 1. Update attendance_logs where attendance_date = '2026-09-14' and status in ('Absent', 'HOA', 'A')
cur.execute("""
    UPDATE attendance_logs
    SET detailed_status_code = 'HO',
        status_code = 'HO',
        status = 'On Holiday',
        detailed_status = 'On Holiday',
        holiday = 1,
        absent = 0
    WHERE attendance_date = '2026-09-14'
      AND (detailed_status_code IN ('HOA', 'A') OR status_code IN ('HOA', 'A') OR status = 'Absent');
""")
updated_count = cur.rowcount
print(f"Updated {updated_count} rows in attendance_logs on 2026-09-14 to 'HO'/'On Holiday'")

# 2. Check for active employees who don't have an attendance_log entry on 2026-09-14
cur.execute("""
    SELECT e.employee_id, e.employee_code, e.employee_name, e.doj
    FROM employees e
    LEFT JOIN attendance_logs a ON e.employee_id = a.employee_id AND a.attendance_date = '2026-09-14'
    WHERE e.status = 'Working'
      AND e.doj <= '2026-09-14'
      AND a.attendance_log_id IS NULL;
""")
missing_active = cur.fetchall()
print(f"Missing logs on 2026-09-14 for active employees: {len(missing_active)}")

cur.execute("SELECT COALESCE(MAX(attendance_log_id), 720436) FROM attendance_logs;")
max_id = cur.fetchone()[0]

for emp in missing_active:
    emp_id = emp[0]
    max_id += 1
    cur.execute("""
        INSERT INTO attendance_logs (
            attendance_log_id, employee_id, attendance_date, status, status_code, detailed_status_code, detailed_status, holiday, absent
        ) VALUES (%s, %s, '2026-09-14', 'On Holiday', 'HO', 'HO', 'On Holiday', 1, 0);
    """, (max_id, emp_id))
    print(f"Inserted holiday log for active employee {emp_id} ({emp[1]} {emp[2]}) with id {max_id}")

conn.commit()

# Verify counts on 2026-09-14
cur.execute("""
    SELECT status, status_code, detailed_status_code, COUNT(*)
    FROM attendance_logs
    WHERE attendance_date = '2026-09-14'
    GROUP BY status, status_code, detailed_status_code;
""")
print("\nNew distribution on 2026-09-14:")
for row in cur.fetchall():
    print(row)

cur.close()
conn.close()
