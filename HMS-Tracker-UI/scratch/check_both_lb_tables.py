import psycopg2

conn = psycopg2.connect(
    dbname="AUTOCRAT ENGINEERS",
    user="postgres",
    password="12345",
    host="localhost",
    port=5432
)
cur = conn.cursor()
cur.execute("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'")
tables = [t[0] for t in cur.fetchall()]
print("Tables in AUTOCRAT ENGINEERS:", tables)
print("Is leave_balances in tables?", "leave_balances" in tables)
print("Is employee_leave_balance in tables?", "employee_leave_balance" in tables)
