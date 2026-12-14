import sys, os, io, csv, re, time
import datetime as dt
import openpyxl
import psycopg2

DB_CONFIG = dict(
    host="localhost",
    port=5432,
    dbname="AUTOCRAT ENGINEERS",
    user="postgres",
    password="12345",
)

EXCEL_PATH = r"d:\attendance\attendance\Latest_Employee.dump_18-09-2026.xlsx"
BATCH_SIZE = 25000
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
            # check excel serial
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
    t0 = time.time()
    print(f"Connecting to database '{DB_CONFIG['dbname']}'...")
    conn = psycopg2.connect(**DB_CONFIG)
    cur = conn.cursor()

    # Get data types from DB for each column
    cur.execute("""
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = 'attendance_logs';
    """)
    type_map = {r[0]: r[1].lower() for r in cur.fetchall()}

    print(f"Opening {EXCEL_PATH} (read_only=True)...")
    wb = openpyxl.load_workbook(EXCEL_PATH, read_only=True, data_only=True)
    ws = wb['Attendance Logs']
    rows_iter = ws.iter_rows(values_only=True)
    header = list(next(rows_iter))

    pg_cols = [to_snake(h) for h in header]
    pg_types = [type_map.get(c, 'text') for c in pg_cols]

    print("Truncating existing attendance_logs table...")
    cur.execute("TRUNCATE TABLE attendance_logs;")
    conn.commit()

    print(f"Streaming and bulk-loading {len(pg_cols)} columns via COPY in batches of {BATCH_SIZE}...")
    cols_sql = ", ".join(f'"{c}"' for c in pg_cols)
    copy_sql = f"COPY attendance_logs ({cols_sql}) FROM STDIN WITH (FORMAT csv, DELIMITER E'\\t', NULL '\\N')"

    buf = io.StringIO()
    writer = csv.writer(buf, delimiter="\t", lineterminator="\n", quoting=csv.QUOTE_MINIMAL)

    total = 0
    pending = 0

    def flush():
        nonlocal buf, writer
        buf.seek(0)
        cur.copy_expert(copy_sql, buf)
        buf = io.StringIO()
        writer = csv.writer(buf, delimiter="\t", lineterminator="\n", quoting=csv.QUOTE_MINIMAL)

    for row in rows_iter:
        out = []
        for val, typ in zip(row, pg_types):
            cv = cast_val(val, typ)
            out.append("\\N" if cv is None else str(cv))
        writer.writerow(out)
        pending += 1
        total += 1

        if pending >= BATCH_SIZE:
            flush()
            conn.commit()
            print(f"  Loaded {total:,} logs...")
            pending = 0

    if pending:
        flush()
        conn.commit()
        print(f"  Loaded {total:,} logs...")

    print(f"\nAll {total:,} rows inserted in {time.time() - t0:.2f}s!")

    # Verify DB contents
    cur.execute("SELECT MIN(attendance_date), MAX(attendance_date), COUNT(*) FROM attendance_logs;")
    res = cur.fetchone()
    print(f"PostgreSQL Verification -> Min Date: {res[0]}, Max Date: {res[1]}, Total Logs: {res[2]:,}")

    cur.execute("SELECT attendance_date, COUNT(*) FROM attendance_logs WHERE attendance_date >= '2026-09-01' GROUP BY attendance_date ORDER BY attendance_date;")
    sept_db = cur.fetchall()
    print(f"September 2026 days in DB: {len(sept_db)} days")
    for d, cnt in sept_db:
        print(f"  {d}: {cnt} logs")

    conn.close()

if __name__ == "__main__":
    main()
