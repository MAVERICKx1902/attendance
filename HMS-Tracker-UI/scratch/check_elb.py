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

cur.execute("""
    SELECT elb.*, e.employee_code, e.employee_name, lt.leave_type_code, lt.leave_type_name
    FROM employee_leave_balance elb
    JOIN employees e ON elb.employee_id = e.employee_id
    JOIN leave_types lt ON elb.leave_type_id = lt.leave_type_id
    WHERE e.employee_name ILIKE '%shashanth%' OR e.employee_code::text ILIKE '%212230027%'
""")
shashanth = cur.fetchall()
print("SHASHANTH LEAVE BALANCES:")
for row in shashanth:
    print(dict(row))

# Also search for other sample employees or see summary
cur.execute("""
    SELECT elb.leave_year, lt.leave_type_code, count(*), avg(elb.leave_balance), min(elb.leave_balance), max(elb.leave_balance)
    FROM employee_leave_balance elb
    JOIN leave_types lt ON elb.leave_type_id = lt.leave_type_id
    GROUP BY elb.leave_year, lt.leave_type_code
    ORDER BY elb.leave_year DESC, lt.leave_type_code
""")
print("\nLEAVE BALANCES BY YEAR & TYPE:")
for row in cur.fetchall():
    print(dict(row))
