import psycopg2

conn = psycopg2.connect(host='localhost', port=5432, user='postgres', password='12345', dbname='AUTOCRAT ENGINEERS')
cur = conn.cursor()
cur.execute("""
    SELECT conname, pg_get_constraintdef(c.oid) 
    FROM pg_constraint c 
    JOIN pg_class t ON c.conrelid = t.oid 
    WHERE t.relname = 'attendance_logs';
""")
print("Constraints on attendance_logs:", cur.fetchall())

cur.execute("""
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns 
    WHERE table_name = 'attendance_logs'
    ORDER BY ordinal_position LIMIT 10;
""")
print("First 10 columns of attendance_logs:")
for r in cur.fetchall():
    print(r)

conn.close()
