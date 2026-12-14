import psycopg2

conn = psycopg2.connect(host='localhost', port=5432, user='postgres', password='12345', dbname='AUTOCRAT ENGINEERS')
cur = conn.cursor()
cur.execute("""
    SELECT employee_id, attendance_date, in_time, out_time, punch_records 
    FROM attendance_logs 
    WHERE punch_records LIKE '%,%,%,%' 
    LIMIT 20;
""")
rows = cur.fetchall()
print(f"Records with 3+ punches ({len(rows)}):")
for r in rows:
    print(r)

# Check max number of punches in punch_records
cur.execute("""
    SELECT punch_records, length(punch_records) - length(replace(punch_records, ',', '')) as comma_count
    FROM attendance_logs 
    WHERE punch_records IS NOT NULL AND punch_records != ''
    ORDER BY comma_count DESC
    LIMIT 10;
""")
max_punches = cur.fetchall()
print("\nMax punch records:")
for mp in max_punches:
    print(mp)

conn.close()
