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

year_val = 2026

cur.execute("""
    SELECT 
        e.employee_id,
        e.employee_code,
        e.employee_name,
        COALESCE(MAX(CASE WHEN lt.leave_type_code = 'PL' THEN elb.leave_balance END), 0) as pl,
        COALESCE(MAX(CASE WHEN lt.leave_type_code = 'CL' THEN elb.leave_balance END), 0) as cl,
        COALESCE(MAX(CASE WHEN lt.leave_type_code = 'SL' THEN elb.leave_balance END), 0) as sl
    FROM employees e
    LEFT JOIN employee_leave_balance elb ON e.employee_id = elb.employee_id AND (elb.leave_year = %s OR elb.leave_year IS NULL)
    LEFT JOIN leave_types lt ON elb.leave_type_id = lt.leave_type_id
    GROUP BY e.employee_id, e.employee_code, e.employee_name
    ORDER BY e.employee_id
""", (year_val,))

rows = cur.fetchall()
print(f"Total employees fetched: {len(rows)}")
for r in rows[:10]:
    print(r['employee_code'], r['employee_name'], f"PL: {r['pl']}, CL: {r['cl']}, SL: {r['sl']}")

# Also check Shashanth specifically
sh = [r for r in rows if 'SHASHANTH' in (r['employee_name'] or '').upper()]
print("Shashanth:", sh)
