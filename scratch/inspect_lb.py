import psycopg2

conn = psycopg2.connect(dbname='AUTOCRAT ENGINEERS', user='postgres', password='12345', host='localhost', port=5432)
cur = conn.cursor()
cur.execute("SELECT column_name, data_type FROM information_schema.columns WHERE table_name='leave_balances';")
for col in cur.fetchall():
    print(col)

cur.execute("SELECT * FROM leave_balances WHERE emp_id='212230030' OR emp_id='1001' OR emp_id='212030002' LIMIT 5;")
for r in cur.fetchall():
    print('ROW:', r)
