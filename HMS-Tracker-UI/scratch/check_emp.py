import psycopg2
from psycopg2.extras import RealDictCursor

conn = psycopg2.connect(
    dbname="AUTOCRAT ENGINEERS",
    user="postgres",
    password="12345",
    host="localhost",
    port=5432
)
cur = conn.cursor(cursor_factory=RealDictCursor)

cur.execute("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'employees'")
cols = [c['column_name'] for c in cur.fetchall()]
print("EMPLOYEE COLUMNS:", cols)

cur.execute("SELECT * FROM employees LIMIT 1")
print("SAMPLE EMPLOYEE:", dict(cur.fetchone()))
