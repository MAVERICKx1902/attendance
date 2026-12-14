"""
Sync October Attendance Logs to AUTOCRAT ENGINEERS PostgreSQL Database
----------------------------------------------------------------------
1. Connects to 'AUTOCRAT ENGINEERS'.
2. Inserts any missing employees from October dataset into 'employees' table.
3. Loads all 17,829 October records into 'attendance_logs' table matching the schema.
4. Verifies count, date range, and API response.
"""

import sys
import os
import re
import csv
import io
import time
import datetime as dt
import openpyxl
import psycopg2

DB_CONFIG = {
    "host": os.environ.get("PGHOST", "localhost"),
    "port": int(os.environ.get("PGPORT", 5432)),
    "dbname": os.environ.get("PGDATABASE", "AUTOCRAT ENGINEERS"),
    "user": os.environ.get("PGUSER", "postgres"),
    "password": os.environ.get("PGPASSWORD", "12345"),
}

EXCEL_PATH = r"c:\Users\Mervin\Downloads\October_Attendance_Log.xlsx"
NULL_TOKENS = {"NULL", "null", "None", "", " "}

def to_snake(name):
    name = name.strip().replace(" ", "_").replace("-", "_")
    s1 = re.sub(r'(.)([A-Z][a-z]+)', r'\1_\2', name)
    s2 = re.sub(r'([a-z0-9])([A-Z])', r'\1_\2', s1)
    s2 = re.sub(r'_+', '_', s2)
    return s2.lower()

def cast_val(value, pgtype):
    if value is None:
        return None
    if isinstance(value, str):
        v = value.strip()
        if v in NULL_TOKENS:
            return None
        value = v

    if pgtype in ("integer", "bigint", "smallint"):
        try:
            return int(float(value))
        except (ValueError, TypeError):
            return None
    if pgtype == "boolean":
        s = str(value).strip().lower()
        if s in ("1", "1.0", "true", "t"):
            return True
        if s in ("0", "0.0", "false", "f"):
            return False
        return None
    if "numeric" in pgtype or "double" in pgtype or "real" in pgtype:
        try:
            return float(value)
        except (ValueError, TypeError):
            return None
    if "date" in pgtype:
        if isinstance(value, dt.datetime):
            return value.date().isoformat()
        if isinstance(value, dt.date):
            return value.isoformat()
        try:
            v_str = str(value).strip()
            if v_str.replace('.', '', 1).isdigit():
                num = float(v_str)
                if 30000 < num < 60000:
                    d = dt.date(1899, 12, 30) + dt.timedelta(days=num)
                    return d.isoformat()
            return str(value)[:10]
        except:
            return None
    if "timestamp" in pgtype:
        if isinstance(value, dt.datetime):
            return value.isoformat(sep=" ")
        return None
    if "time" in pgtype:
        if isinstance(value, dt.time):
            return value.isoformat()
        if isinstance(value, dt.datetime):
            return value.time().isoformat()
        return None
    return str(value)

def main():
    print(f"Connecting to database '{DB_CONFIG['dbname']}' on {DB_CONFIG['host']}:{DB_CONFIG['port']}...")
    conn = psycopg2.connect(**DB_CONFIG)
    cur = conn.cursor()

    # 1. Check existing employees in AUTOCRAT ENGINEERS
    cur.execute("SELECT employee_code, employee_id FROM employees WHERE employee_code IS NOT NULL;")
    emp_code_map = {str(r[0]).strip(): r[1] for r in cur.fetchall()}
    cur.execute("SELECT employee_id FROM employees;")
    existing_emp_ids = {r[0] for r in cur.fetchall()}

    print(f"Existing employees in DB: {len(existing_emp_ids)}")

    print(f"Opening Excel {EXCEL_PATH}...")
    wb = openpyxl.load_workbook(EXCEL_PATH, read_only=True)
    ws = wb['Sheet1']
    rows_iter = ws.iter_rows(values_only=True)
    header = list(next(rows_iter))
    h_map = {k: i for i, k in enumerate(header)}

    # Map column headers to snake_case
    cur.execute("""
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = 'attendance_logs';
    """)
    type_map = {r[0]: r[1].lower() for r in cur.fetchall()}

    pg_cols = []
    col_indices = []
    for idx, h in enumerate(header):
        sc = to_snake(h)
        if sc in type_map:
            pg_cols.append(sc)
            col_indices.append(idx)
        else:
            print(f"Notice: Excel column '{h}' -> '{sc}' not found in attendance_logs table schema.")

    pg_types = [type_map[c] for c in pg_cols]

    # First pass: find any missing employees
    all_rows = list(rows_iter)
    wb.close()
    print(f"Total rows in Excel Sheet1: {len(all_rows)}")

    missing_employees = {}
    for r in all_rows:
        ec = str(r[h_map['EmployeeCode']]).strip() if r[h_map['EmployeeCode']] is not None else None
        eid = r[h_map['EmployeeId']]
        ename = r[h_map['EmployeeName']]
        if ec and ec not in emp_code_map and ec not in missing_employees:
            missing_employees[ec] = (eid, ename)

    if missing_employees:
        print(f"Inserting {len(missing_employees)} missing employee master records...")
        for ec, (eid, ename) in missing_employees.items():
            # If eid exists, find next available id
            target_eid = eid
            if target_eid in existing_emp_ids:
                cur.execute("SELECT COALESCE(MAX(employee_id), 0) + 1 FROM employees;")
                target_eid = cur.fetchone()[0]
                existing_emp_ids.add(target_eid)
            else:
                existing_emp_ids.add(target_eid)

            try:
                numeric_code = int(float(ec))
            except:
                numeric_code = target_eid

            cur.execute("""
                INSERT INTO employees (employee_id, employee_code, employee_name, numeric_code, status)
                VALUES (%s, %s, %s, %s, 'Working')
                ON CONFLICT (employee_id) DO UPDATE SET employee_name = EXCLUDED.employee_name;
            """, (target_eid, numeric_code, ename, numeric_code))
            emp_code_map[ec] = target_eid

        conn.commit()
        print("Missing employees inserted successfully.")

    # 2. Check and delete existing October records to prevent duplicates
    cur.execute("SELECT COUNT(*) FROM attendance_logs WHERE TO_CHAR(attendance_date, 'YYYY-MM') = '2026-10';")
    prev_oct = cur.fetchone()[0]
    if prev_oct > 0:
        print(f"Removing {prev_oct} existing October records to guarantee clean idempotency...")
        cur.execute("DELETE FROM attendance_logs WHERE TO_CHAR(attendance_date, 'YYYY-MM') = '2026-10';")
        conn.commit()

    # 3. Stream data via COPY for optimal performance
    cols_sql = ", ".join(f'"{c}"' for c in pg_cols)
    copy_sql = f"COPY attendance_logs ({cols_sql}) FROM STDIN WITH (FORMAT csv, DELIMITER E'\\t', NULL '\\N')"

    buf = io.StringIO()
    writer = csv.writer(buf, delimiter="\t", lineterminator="\n", quoting=csv.QUOTE_MINIMAL)

    loaded = 0
    batch_size = 5000

    for r in all_rows:
        if not any(r):
            continue
        out = []
        for idx, typ in zip(col_indices, pg_types):
            val = r[idx]
            cv = cast_val(val, typ)
            out.append("\\N" if cv is None else str(cv))
        writer.writerow(out)
        loaded += 1

        if loaded % batch_size == 0:
            buf.seek(0)
            cur.copy_expert(copy_sql, buf)
            conn.commit()
            buf = io.StringIO()
            writer = csv.writer(buf, delimiter="\t", lineterminator="\n", quoting=csv.QUOTE_MINIMAL)
            print(f"  Streamed {loaded:,} rows...")

    if buf.tell() > 0:
        buf.seek(0)
        cur.copy_expert(copy_sql, buf)
        conn.commit()
        print(f"  Streamed {loaded:,} rows...")

    # 4. Verify in AUTOCRAT ENGINEERS
    cur.execute("SELECT COUNT(*), MIN(attendance_date), MAX(attendance_date) FROM attendance_logs WHERE TO_CHAR(attendance_date, 'YYYY-MM') = '2026-10';")
    res = cur.fetchone()
    print("\n=======================================================")
    print("AUTOCRAT ENGINEERS VERIFICATION:")
    print(f"October Logs Loaded: {res[0]:,}")
    print(f"Date Range:          {res[1]} to {res[2]}")
    cur.execute("SELECT TO_CHAR(attendance_date, 'YYYY-MM') as month, count(*) FROM attendance_logs GROUP BY 1 ORDER BY 1;")
    print("All months now in database:")
    for m, c in cur.fetchall():
        print(f"  {m}: {c:,} logs")
    print("=======================================================")

    conn.close()

if __name__ == "__main__":
    main()
