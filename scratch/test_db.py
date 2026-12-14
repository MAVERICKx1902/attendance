import psycopg2

conn = psycopg2.connect(host="localhost", port=5432, dbname="AUTOCRAT ENGINEERS", user="postgres", password="12345")
cur = conn.cursor()
cur.execute("SELECT column_name FROM information_schema.columns WHERE table_name = 'attendance_logs' AND column_name LIKE '%code%';")
print("code columns:", cur.fetchall())
cur.execute("SELECT column_name FROM information_schema.columns WHERE table_name = 'attendance_logs' AND column_name LIKE '%emp%';")
print("emp columns:", cur.fetchall())
conn.close()
