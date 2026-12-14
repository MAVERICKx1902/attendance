import psycopg2

conn = psycopg2.connect(host='localhost', port=5432, user='postgres', password='12345', dbname='AUTOCRAT ENGINEERS')
cur = conn.cursor()
cur.execute('SELECT MIN(attendance_date), MAX(attendance_date), COUNT(DISTINCT attendance_date) FROM attendance_logs;')
min_d, max_d, count_d = cur.fetchone()
print(f"Date range: {min_d} to {max_d}, Total distinct dates: {count_d}")

cur.execute("""
    SELECT TO_CHAR(attendance_date, 'YYYY-MM') as month, COUNT(*) 
    FROM attendance_logs 
    GROUP BY month 
    ORDER BY month;
""")
print("\nMonths available in attendance_logs:")
for m, cnt in cur.fetchall():
    print(f"  Month {m}: {cnt} logs")

conn.close()
