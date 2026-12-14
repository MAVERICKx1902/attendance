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
print("Tables:", tables)

for t in tables:
    if 'leave' in t.lower() or 'balance' in t.lower():
        cur.execute(f"SELECT column_name, data_type FROM information_schema.columns WHERE table_name = '{t}'")
        cols = cur.fetchall()
        print(f"\nTable {t} columns:")
        for c in cols:
            print("  ", c[0], ":", c[1])
        cur.execute(f"SELECT count(*) FROM \"{t}\"")
        print("  row count:", cur.fetchone()[0])
