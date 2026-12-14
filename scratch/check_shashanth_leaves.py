import sys
import os
sys.path.append(os.path.abspath('.'))
from backend.api.db import get_db_cursor

with get_db_cursor() as cur:
    cur.execute("""
        SELECT e.employee_id, e.employee_code, e.employee_name, lt.leave_type_name, lt.leave_type_code, elb.leave_balance, elb.leave_year
        FROM employees e
        JOIN employee_leave_balance elb ON e.employee_id = elb.employee_id
        JOIN leave_types lt ON elb.leave_type_id = lt.leave_type_id
        WHERE e.employee_name ILIKE '%SHASHANTH%'
        ORDER BY elb.leave_year DESC, lt.leave_type_code;
    """)
    rows = cur.fetchall()
    print("C G Shashanth leave balances:")
    for r in rows:
        print(r)
