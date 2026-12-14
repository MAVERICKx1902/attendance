import psycopg2

conn = psycopg2.connect(host='localhost', port=5432, user='postgres', password='12345', dbname='AUTOCRAT ENGINEERS')
cur = conn.cursor()
cur.execute("SELECT employee_id, employee_name, employee_code FROM employees WHERE employee_name ILIKE '%Mervin%';")
mervin_emps = cur.fetchall()
print("Mervin in employees table:", mervin_emps)

for eid, ename, ecode in mervin_emps:
    cur.execute("SELECT attendance_date, detailed_status_code, status, in_time, out_time FROM attendance_logs WHERE employee_id = %s AND attendance_date >= '2026-09-01' ORDER BY attendance_date;", (eid,))
    logs = cur.fetchall()
    print(f"\nMervin (id={eid}) September logs:")
    for l in logs:
        print(" ", l)

conn.close()
