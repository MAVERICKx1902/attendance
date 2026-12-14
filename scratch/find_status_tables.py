import psycopg2

conn = psycopg2.connect(host='localhost', port=5432, user='postgres', password='12345', dbname='AUTOCRAT ENGINEERS')
cur = conn.cursor()

# Find columns matching 'status' or 'detailed'
cur.execute("""
    SELECT table_name, column_name 
    FROM information_schema.columns 
    WHERE column_name LIKE '%detailed%' OR column_name LIKE '%status_code%';
""")
matches = cur.fetchall()
print("Columns matching detailed or status_code:", matches)

# Also list all tables and views in public schema
cur.execute("""
    SELECT table_name, table_type 
    FROM information_schema.tables 
    WHERE table_schema='public';
""")
all_tables = cur.fetchall()
print("\nAll tables/views in AUTOCRAT ENGINEERS:")
for t in all_tables:
    print(f"  {t[1]}: {t[0]}")

conn.close()
