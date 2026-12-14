import psycopg2

conn = psycopg2.connect(host='localhost', port=5432, user='postgres', password='12345', dbname='AUTOCRAT ENGINEERS')
cur = conn.cursor()

cur.execute("""
    SELECT
        tc.table_name, 
        kcu.column_name, 
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name 
    FROM 
        information_schema.table_constraints AS tc 
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_name IN ('employees', 'attendance_logs');
""")
fks = cur.fetchall()
print("Foreign keys on employees and attendance_logs:")
for fk in fks:
    print(fk)

conn.close()
