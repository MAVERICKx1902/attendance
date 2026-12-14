"""
Ingest October Attendance Logs into PostgreSQL (SmartOfficedb)
--------------------------------------------------------------
Author: Senior Data Engineer & Backend Developer
Purpose: Ingest and upsert time-series attendance punch data from
         October_Attendance_Log.xlsx into local PostgreSQL ('SmartOfficedb')
         using composite unique key (employee_code, attendance_date).

Rules Enforced:
1. Primary Identifier Matching: Strictly matches and upserts records using EmployeeCode
   (and AttendanceDate) to align seamlessly with employee profiles.
2. Field Processing:
   - EmployeeCode
   - EmployeeName
   - AttendanceDate
   - InTime
   - OutTime
   - Duration, TotalDuration
   - Status, DetailedStatus
   - LateBy, EarlyBy
3. PostgreSQL Database Upsert:
   - Connects to SmartOfficedb on localhost:5432 (creates DB if absent).
   - Idempotent upsert via ON CONFLICT (employee_code, attendance_date) DO UPDATE.
   - Exact count confirmation and validation logging.
"""

import os
import sys
import argparse
import logging
from datetime import datetime, date, time
import openpyxl
import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
from psycopg2.extras import execute_values

# Configure Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger("AttendanceIngestion")

# Database Connection Defaults
DB_HOST = os.environ.get("PGHOST", "localhost")
DB_PORT = int(os.environ.get("PGPORT", 5432))
DB_USER = os.environ.get("PGUSER", "postgres")
DB_PASSWORD = os.environ.get("PGPASSWORD", "12345")
TARGET_DBNAME = os.environ.get("PGDATABASE", "SmartOfficedb")

DEFAULT_EXCEL_PATH = r"c:\Users\Mervin\Downloads\October_Attendance_Log.xlsx"


def ensure_database_exists(host, port, user, password, dbname):
    """
    Connects to PostgreSQL default maintenance db ('postgres')
    and creates the target database if it does not already exist.
    """
    logger.info(f"Checking existence of database '{dbname}' on {host}:{port}...")
    try:
        conn = psycopg2.connect(
            host=host,
            port=port,
            user=user,
            password=password,
            dbname="postgres"
        )
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        cur = conn.cursor()
        
        cur.execute("SELECT 1 FROM pg_database WHERE datname = %s;", (dbname,))
        exists = cur.fetchone()
        
        if not exists:
            logger.info(f"Database '{dbname}' does not exist. Creating database now...")
            cur.execute(f'CREATE DATABASE "{dbname}";')
            logger.info(f"Database '{dbname}' successfully created.")
        else:
            logger.info(f"Database '{dbname}' verified existing.")
            
        cur.close()
        conn.close()
    except Exception as e:
        logger.error(f"Failed during database verification/creation: {e}")
        raise


def get_target_connection(host, port, user, password, dbname):
    """Establishes connection to the target database."""
    return psycopg2.connect(
        host=host,
        port=port,
        user=user,
        password=password,
        dbname=dbname
    )


def initialize_schema(conn):
    """
    Initializes employee master and attendance tables with proper
    composite unique constraints and indexes for high-speed upsert operations.
    """
    logger.info("Initializing schema (employees, attendance tables, constraints, indexes)...")
    cur = conn.cursor()
    
    # 1. Employees table
    cur.execute("""
        CREATE TABLE IF NOT EXISTS employees (
            employee_code VARCHAR(50) PRIMARY KEY,
            employee_name VARCHAR(255) NOT NULL,
            created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
    """)

    # 2. Attendance table with composite unique constraint
    cur.execute("""
        CREATE TABLE IF NOT EXISTS attendance (
            id SERIAL PRIMARY KEY,
            employee_code VARCHAR(50) NOT NULL REFERENCES employees(employee_code) ON UPDATE CASCADE,
            employee_name VARCHAR(255) NOT NULL,
            attendance_date DATE NOT NULL,
            in_time TIME WITHOUT TIME ZONE,
            out_time TIME WITHOUT TIME ZONE,
            duration INTEGER DEFAULT 0,
            total_duration INTEGER DEFAULT 0,
            status VARCHAR(50),
            detailed_status VARCHAR(100),
            late_by INTEGER DEFAULT 0,
            early_by INTEGER DEFAULT 0,
            created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT uq_attendance_emp_date UNIQUE (employee_code, attendance_date)
        );
    """)

    # 3. Create indexes for analytical and search queries
    cur.execute("CREATE INDEX IF NOT EXISTS idx_attendance_emp_code ON attendance(employee_code);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(attendance_date);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_attendance_status ON attendance(status);")

    # 4. View alias: attendance_logs pointing to attendance
    cur.execute("CREATE OR REPLACE VIEW attendance_logs AS SELECT * FROM attendance;")
    
    conn.commit()
    cur.close()
    logger.info("Schema initialized successfully.")


def parse_time(val):
    """Helper to convert string or datetime.time or datetime.datetime to datetime.time."""
    if val is None or val == "" or str(val).strip().upper() == "NULL":
        return None
    if isinstance(val, time):
        return val
    if isinstance(val, datetime):
        return val.time()
    s = str(val).strip()
    for fmt in ("%H:%M:%S", "%H:%M", "%I:%M:%S %p", "%I:%M %p"):
        try:
            return datetime.strptime(s, fmt).time()
        except ValueError:
            pass
    return None


def parse_date(val):
    """Helper to convert string or datetime to datetime.date."""
    if val is None or val == "":
        return None
    if isinstance(val, date) and not isinstance(val, datetime):
        return val
    if isinstance(val, datetime):
        return val.date()
    s = str(val).strip()
    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%Y/%m/%d"):
        try:
            return datetime.strptime(s, fmt).date()
        except ValueError:
            pass
    return None


def parse_int(val, default=0):
    """Helper to safely parse integer values."""
    if val is None or val == "" or str(val).strip().upper() == "NULL":
        return default
    try:
        return int(float(val))
    except (ValueError, TypeError):
        return default


def sanitize_str(val):
    """Helper to sanitize string values."""
    if val is None:
        return None
    s = str(val).strip()
    if s.upper() == "NULL" or s == "":
        return None
    return s


def load_and_validate_excel(file_path):
    """
    Loads Sheet1 from the specified Excel workbook, extracts required fields,
    validates integrity, and groups data for employee profile upsert and attendance upsert.
    """
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"Attendance file not found: {file_path}")

    logger.info(f"Opening Excel dataset: {file_path}")
    wb = openpyxl.load_workbook(file_path, read_only=True)
    if "Sheet1" not in wb.sheetnames:
        raise ValueError(f"'Sheet1' not found in workbook. Available sheets: {wb.sheetnames}")

    sheet = wb["Sheet1"]
    row_iter = sheet.iter_rows(values_only=True)
    
    header = next(row_iter, None)
    if not header:
        raise ValueError("The workbook sheet is empty.")

    h_map = {str(col).strip(): idx for idx, col in enumerate(header) if col is not None}
    
    # Required field validation
    required_fields = [
        "EmployeeCode", "EmployeeName", "AttendanceDate",
        "InTime", "OutTime", "Duration", "TotalDuration",
        "Status", "DetailedStatus", "LateBy", "EarlyBy"
    ]
    missing_fields = [f for f in required_fields if f not in h_map]
    if missing_fields:
        raise KeyError(f"Missing required columns in Sheet1: {missing_fields}")

    logger.info("Parsing and validating records...")
    employees_map = {}
    attendance_records = []
    skipped_rows = 0

    for row_idx, row in enumerate(row_iter, start=2):
        if not any(row):
            skipped_rows += 1
            continue

        raw_emp_code = row[h_map["EmployeeCode"]]
        raw_emp_name = row[h_map["EmployeeName"]]
        raw_att_date = row[h_map["AttendanceDate"]]

        if raw_emp_code is None or raw_att_date is None:
            logger.warning(f"Row {row_idx}: Skipped due to missing EmployeeCode or AttendanceDate.")
            skipped_rows += 1
            continue

        emp_code = str(raw_emp_code).strip()
        emp_name = sanitize_str(raw_emp_name) or "Unknown"
        att_date = parse_date(raw_att_date)

        if not att_date:
            logger.warning(f"Row {row_idx}: Invalid AttendanceDate '{raw_att_date}'. Skipping.")
            skipped_rows += 1
            continue

        in_time = parse_time(row[h_map["InTime"]])
        out_time = parse_time(row[h_map["OutTime"]])
        duration = parse_int(row[h_map["Duration"]], default=0)
        total_duration = parse_int(row[h_map["TotalDuration"]], default=0)
        status = sanitize_str(row[h_map["Status"]])
        detailed_status = sanitize_str(row[h_map["DetailedStatus"]])
        late_by = parse_int(row[h_map["LateBy"]], default=0)
        early_by = parse_int(row[h_map["EarlyBy"]], default=0)

        # Retain employee profile
        if emp_code not in employees_map:
            employees_map[emp_code] = emp_name

        attendance_records.append((
            emp_code,
            emp_name,
            att_date,
            in_time,
            out_time,
            duration,
            total_duration,
            status,
            detailed_status,
            late_by,
            early_by
        ))

    wb.close()
    logger.info(f"Excel parsing complete: {len(attendance_records)} valid records, {len(employees_map)} distinct employees (Skipped: {skipped_rows} empty/invalid rows).")
    return employees_map, attendance_records


def upsert_employee_profiles(conn, employees_map):
    """
    Upserts employee master profiles strictly matching EmployeeCode.
    """
    logger.info(f"Upserting {len(employees_map)} employee master profiles...")
    cur = conn.cursor()
    emp_tuples = [(code, name) for code, name in employees_map.items()]
    
    upsert_sql = """
        INSERT INTO employees (employee_code, employee_name)
        VALUES %s
        ON CONFLICT (employee_code) DO UPDATE
        SET employee_name = EXCLUDED.employee_name,
            updated_at = CURRENT_TIMESTAMP;
    """
    execute_values(cur, upsert_sql, emp_tuples, page_size=1000)
    conn.commit()
    cur.close()
    logger.info("Employee profiles successfully upserted.")


def upsert_attendance_records(conn, attendance_records, batch_size=2000):
    """
    Upserts attendance records into the attendance table using
    (employee_code, attendance_date) as the composite unique key.
    """
    total_records = len(attendance_records)
    logger.info(f"Beginning upsert of {total_records} attendance records (Batch size: {batch_size})...")
    cur = conn.cursor()

    upsert_sql = """
        INSERT INTO attendance (
            employee_code,
            employee_name,
            attendance_date,
            in_time,
            out_time,
            duration,
            total_duration,
            status,
            detailed_status,
            late_by,
            early_by
        ) VALUES %s
        ON CONFLICT (employee_code, attendance_date) DO UPDATE
        SET employee_name   = EXCLUDED.employee_name,
            in_time         = EXCLUDED.in_time,
            out_time        = EXCLUDED.out_time,
            duration        = EXCLUDED.duration,
            total_duration  = EXCLUDED.total_duration,
            status          = EXCLUDED.status,
            detailed_status = EXCLUDED.detailed_status,
            late_by         = EXCLUDED.late_by,
            early_by        = EXCLUDED.early_by,
            updated_at      = CURRENT_TIMESTAMP;
    """

    for i in range(0, total_records, batch_size):
        batch = attendance_records[i : i + batch_size]
        execute_values(cur, upsert_sql, batch, page_size=batch_size)
        logger.info(f"Processed batch: {min(i + batch_size, total_records)} / {total_records} rows...")

    conn.commit()
    cur.close()
    logger.info(f"Upsert complete: {total_records} records successfully committed.")


def verify_database_state(conn):
    """
    Executes verification queries against SmartOfficedb and prints
    detailed metrics to ensure complete idempotency and data integrity.
    """
    logger.info("------------------------------------------------------------")
    logger.info("Verifying PostgreSQL database state for October logs...")
    cur = conn.cursor()

    # Total employees
    cur.execute("SELECT COUNT(*) FROM employees;")
    emp_count = cur.fetchone()[0]

    # Total attendance records
    cur.execute("SELECT COUNT(*) FROM attendance;")
    total_att = cur.fetchone()[0]

    # October specific count and date range
    cur.execute("""
        SELECT COUNT(*), MIN(attendance_date), MAX(attendance_date)
        FROM attendance
        WHERE TO_CHAR(attendance_date, 'YYYY-MM') = '2026-10';
    """)
    oct_count, min_date, max_date = cur.fetchone()

    # Status distribution
    cur.execute("""
        SELECT status, COUNT(*)
        FROM attendance
        WHERE TO_CHAR(attendance_date, 'YYYY-MM') = '2026-10'
        GROUP BY status
        ORDER BY COUNT(*) DESC;
    """)
    status_distribution = cur.fetchall()

    # Sample rows
    cur.execute("""
        SELECT employee_code, employee_name, attendance_date, in_time, out_time, duration, total_duration, status, late_by, early_by
        FROM attendance
        WHERE TO_CHAR(attendance_date, 'YYYY-MM') = '2026-10'
        ORDER BY attendance_date ASC, employee_code ASC
        LIMIT 5;
    """)
    samples = cur.fetchall()

    cur.close()

    logger.info("================ INGESTION VERIFICATION SUMMARY ================")
    logger.info(f"Target Database:                  {TARGET_DBNAME}")
    logger.info(f"Total Master Employees in DB:     {emp_count}")
    logger.info(f"Total Attendance Rows in DB:      {total_att}")
    logger.info(f"October 2026 Ingested Rows:       {oct_count}")
    logger.info(f"October Date Range:               {min_date} to {max_date}")
    logger.info("Attendance Status Distribution:")
    for status, count in status_distribution:
        logger.info(f"   - {status or 'None':<20}: {count:>6} records")
    logger.info("Sample Ingested Records (First 5):")
    for s in samples:
        logger.info(f"   - Emp: {s[0]} ({s[1]}), Date: {s[2]}, In: {s[3]}, Out: {s[4]}, Dur: {s[5]}m, Status: {s[7]}, Late: {s[8]}, Early: {s[9]}")
    logger.info("================================================================")
    return oct_count


def run_pipeline(excel_path=DEFAULT_EXCEL_PATH):
    """Orchestrates end-to-end ingestion pipeline."""
    start_time = datetime.now()
    logger.info("========================================================")
    logger.info("STARTING OCTOBER ATTENDANCE INGESTION PIPELINE")
    logger.info(f"Source Excel:   {excel_path}")
    logger.info(f"Target Server:  {DB_HOST}:{DB_PORT}")
    logger.info(f"Target Database: {TARGET_DBNAME}")
    logger.info("========================================================")

    # 1. Ensure target DB exists
    ensure_database_exists(DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, TARGET_DBNAME)

    # 2. Connect to target DB
    conn = get_target_connection(DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, TARGET_DBNAME)

    try:
        # 3. Initialize schema
        initialize_schema(conn)

        # 4. Extract and parse data from Excel
        employees_map, attendance_records = load_and_validate_excel(excel_path)

        # 5. Upsert employee profiles (strict matching identifier)
        upsert_employee_profiles(conn, employees_map)

        # 6. Upsert attendance records with composite key
        upsert_attendance_records(conn, attendance_records)

        # 7. Verify ingestion
        oct_count = verify_database_state(conn)

        elapsed = (datetime.now() - start_time).total_seconds()
        logger.info(f"SUCCESS: Pipeline finished cleanly in {elapsed:.2f} seconds.")
        logger.info(f"EXACT ROWS PROCESSED FOR OCTOBER: {oct_count}")
        return oct_count
    finally:
        conn.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Ingest October Attendance Logs into SmartOfficedb")
    parser.add_argument("--file", "-f", default=DEFAULT_EXCEL_PATH, help="Path to October_Attendance_Log.xlsx")
    args = parser.parse_args()

    run_pipeline(excel_path=args.file)
