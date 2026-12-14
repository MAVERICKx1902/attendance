import psycopg2
import json

conn = psycopg2.connect(host='localhost', port=5432, user='postgres', password='12345', dbname='AUTOCRAT ENGINEERS')
cur = conn.cursor()

with open(r'd:\attendance\attendance\HMS-Tracker-UI\public\processed_hr_data.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

employees = data.get('employees', [])
print(f"Syncing {len(employees)} employees into PostgreSQL 'AUTOCRAT ENGINEERS'...")

# Check if status column exists in employees
cur.execute("SELECT column_name FROM information_schema.columns WHERE table_name = 'employees' AND column_name = 'status';")
if not cur.fetchone():
    cur.execute("ALTER TABLE employees ADD COLUMN status VARCHAR(50) DEFAULT 'Working';")

# Upsert employees
updated_count = 0
for emp in employees:
    eid = int(emp['emp_id'])
    ename = emp['emp_name']
    raw_code = emp.get('emp_code', str(eid))
    ecode = int(raw_code) if str(raw_code).isdigit() else None
    dept = emp.get('department', 'General')
    desig = emp.get('designation', 'Staff')
    doj = emp.get('doj')
    status = emp.get('status', 'Working')
    is_active = True if status == 'Working' else False

    cur.execute("""
        INSERT INTO employees (employee_id, employee_code, employee_name, status, doj)
        VALUES (%s, %s, %s, %s, %s)
        ON CONFLICT (employee_id) DO UPDATE SET
            employee_code = EXCLUDED.employee_code,
            employee_name = EXCLUDED.employee_name,
            status = EXCLUDED.status,
            doj = COALESCE(EXCLUDED.doj, employees.doj);
    """, (eid, ecode, ename, status, doj))
    updated_count += 1

conn.commit()

# Verify counts in DB
cur.execute("SELECT status, COUNT(*) FROM employees GROUP BY status;")
print("PostgreSQL employees status distribution:", cur.fetchall())

conn.close()
print(f"Successfully synced {updated_count} employees to PostgreSQL.")
