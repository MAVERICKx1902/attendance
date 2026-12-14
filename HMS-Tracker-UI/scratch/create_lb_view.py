import psycopg2

conn = psycopg2.connect(
    dbname="AUTOCRAT ENGINEERS",
    user="postgres",
    password="12345",
    host="localhost",
    port=5432
)
cur = conn.cursor()

# Create view leave_balances matching schema.sql
create_view_sql = """
CREATE OR REPLACE VIEW public.leave_balances AS
SELECT 
    COALESCE(e.employee_code::text, e.employee_id::text) as emp_id,
    COALESCE(MAX(CASE WHEN lt.leave_type_code = 'PL' THEN elb.leave_balance END), 0) as pl_total,
    COALESCE(MAX(CASE WHEN lt.leave_type_code = 'PL' THEN elb.leave_balance END), 0) as pl_remaining,
    COALESCE(MAX(CASE WHEN lt.leave_type_code = 'CL' THEN elb.leave_balance END), 0) as cl_total,
    COALESCE(MAX(CASE WHEN lt.leave_type_code = 'CL' THEN elb.leave_balance END), 0) as cl_remaining,
    COALESCE(MAX(CASE WHEN lt.leave_type_code = 'SL' THEN elb.leave_balance END), 0) as sl_total,
    COALESCE(MAX(CASE WHEN lt.leave_type_code = 'SL' THEN elb.leave_balance END), 0) as sl_remaining
FROM employees e
LEFT JOIN employee_leave_balance elb ON e.employee_id = elb.employee_id
LEFT JOIN leave_types lt ON elb.leave_type_id = lt.leave_type_id
GROUP BY e.employee_code, e.employee_id;
"""
cur.execute(create_view_sql)
conn.commit()

cur.execute("SELECT * FROM public.leave_balances LIMIT 5")
for r in cur.fetchall():
    print("View row:", r)
print("View created successfully!")
