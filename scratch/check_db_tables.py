import sys
import os
sys.path.append(os.path.abspath('.'))
from backend.api.db import get_db_cursor

with get_db_cursor() as cur:
    cur.execute("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;")
    tables = [t[0] for t in cur.fetchall()]
    print("Tables:", tables)

    for tbl in tables:
        if 'leave' in tbl or 'balance' in tbl:
            cur.execute(f"SELECT column_name, data_type FROM information_schema.columns WHERE table_name = '{tbl}';")
            cols = cur.fetchall()
            print(f"\nColumns for {tbl}:", cols)
            cur.execute(f"SELECT COUNT(*) FROM {tbl};")
            print(f"Row count for {tbl}:", cur.fetchone()[0])
            cur.execute(f"SELECT * FROM {tbl} LIMIT 5;")
            print(f"Sample rows from {tbl}:", cur.fetchall())
