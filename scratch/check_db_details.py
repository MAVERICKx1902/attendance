import psycopg2

conn = psycopg2.connect(host='localhost', port=5432, user='postgres', password='12345', dbname='AUTOCRAT ENGINEERS')
cur = conn.cursor()

cur.execute("SELECT MIN(attendance_date), MAX(attendance_date), COUNT(*) FROM attendance_logs;")
print("attendance_logs in DB:", cur.fetchone())

cur.execute("SELECT COUNT(*) FROM employees;")
print("employees count in DB:", cur.fetchone()[0])

cur.execute("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'employees';")
print("employees columns in DB:", [c[0] for c in cur.fetchall()])

cur.execute("SELECT attendance_date, COUNT(*) FROM attendance_logs WHERE attendance_date >= '2026-09-01' GROUP BY attendance_date ORDER BY attendance_date;")
print("September dates in DB:", cur.fetchall())
conn.close()
