import psycopg2

conn = psycopg2.connect(host='localhost', port=5432, user='postgres', password='12345', dbname='AUTOCRAT ENGINEERS')
cur = conn.cursor()
cur.execute("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'attendance_logs';")
cols = [c[0] for c in cur.fetchall()]
print(f"attendance_logs has {len(cols)} columns in DB:")
print(cols[:25])

cur.execute("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'employees';")
emp_cols = [c[0] for c in cur.fetchall()]
print(f"employees has {len(emp_cols)} columns in DB:")
print("Status in emp_cols?", 'status' in emp_cols)

conn.close()
