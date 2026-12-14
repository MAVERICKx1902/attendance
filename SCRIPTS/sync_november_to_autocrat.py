"""
Sync November 2026 Attendance Logs to AUTOCRAT ENGINEERS PostgreSQL Database
---------------------------------------------------------------------------
1. Connects to 'AUTOCRAT ENGINEERS'.
2. Inserts any missing November joiners from the CSV into 'employees' (with
   resolved department_id, designation, doj, and active flags) and repairs
   missing/numeric name, department_id, designation, or doj on existing recent
   joiners present in the CSV.
3. Removes any existing '2026-11' records in 'attendance_logs' for idempotency.
4. Transforms CSV fields (DD-Mon-YY dates, HH:MM durations -> integer minutes,
   status/leave/off flags across all status patterns, sequential attendance_log_id)
   and bulk-loads via COPY.
5. Leaves 'employee_leave_balance' and 'leave_balances' untouched.
6. Verifies count, date range, joiners, and monthly totals.
"""

import csv
import io
import os
import sys
from datetime import datetime
import psycopg2

DB_CONFIG = {
    "host": os.environ.get("PGHOST", "localhost"),
    "port": int(os.environ.get("PGPORT", 5432)),
    "dbname": os.environ.get("PGDATABASE", "AUTOCRAT ENGINEERS"),
    "user": os.environ.get("PGUSER", "postgres"),
    "password": os.environ.get("PGPASSWORD", "12345"),
}

DEFAULT_CSV_PATH = r"D:\attendance\attendance_copy\EmployeeAttendanceLogs (66).csv"

PG_COLS = [
    "attendance_log_id",
    "attendance_date",
    "attendance_date_str",
    "employee_id",
    "begin_time",
    "end_time",
    "in_time",
    "out_time",
    "duration",
    "total_duration",
    "late_by",
    "early_by",
    "over_time",
    "leave_type",
    "leave_status",
    "is_on_leave",
    "status",
    "detailed_status",
    "status_code",
    "detailed_status_code",
    "weekly_off",
    "holiday",
    "present",
    "absent",
    "punch_records",
]


def parse_csv_date(val):
    """Parse 'DD-Mon-YY' (or ISO/DMY fallback) into YYYY-MM-DD string."""
    if not val:
        return None
    s = val.strip()
    for fmt in ("%d-%b-%y", "%d-%b-%Y", "%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y"):
        try:
            return datetime.strptime(s, fmt).date().isoformat()
        except ValueError:
            continue
    return None


def parse_csv_time(val):
    """Parse 'HH:MM:SS' or 'HH:MM' into HH:MM:SS string, or None."""
    if not val:
        return None
    s = val.strip()
    for fmt in ("%H:%M:%S", "%H:%M"):
        try:
            return datetime.strptime(s, fmt).time().isoformat()
        except ValueError:
            continue
    return None


def hhmm_to_minutes(val):
    """Convert 'HH:MM' or 'HH:MM:SS' string (or numeric) into integer minutes."""
    if not val:
        return 0
    s = val.strip()
    if ":" in s:
        parts = s.split(":")
        try:
            hours = int(parts[0])
            mins = int(parts[1])
            return hours * 60 + mins
        except (ValueError, IndexError):
            return 0
    try:
        return int(float(s))
    except ValueError:
        return 0


def infer_leave_type(leave_type, status_code):
    """Return explicit LeaveType or infer single leave type from compound status code."""
    lt = (leave_type or "").strip()
    if lt:
        return lt
    sc = (status_code or "").upper()
    if "LOP" in sc:
        return None
    found = [t for t in ("PL", "CL", "SL") if t in sc]
    return found[0] if len(found) == 1 else None


def derive_flags(att_status, status_code, leave_type):
    """Derive is_on_leave, weekly_off, holiday, present, and absent flags."""
    sc = (status_code or "").strip()
    sc_upper = sc.upper()
    st_upper = (att_status or "").strip().upper()
    lt = (leave_type or "").strip()

    is_on_leave = (
        bool(lt)
        or "(L)" in sc_upper
        or "LEAVE" in st_upper
        or any(t in sc_upper for t in ("PL", "CL", "SL"))
        or sc_upper.startswith("1/2A(")
        or sc_upper.startswith("L(")
    )
    weekly_off = 1 if sc_upper in ("WO", "WOA") else 0
    holiday = 1 if sc_upper in ("HO", "HOA") else 0

    present = "0.00"
    absent = "0.00"

    if sc_upper == "P" or st_upper == "PRESENT":
        present = "1.00"
    elif sc_upper.startswith("P(") or st_upper.startswith("PRESENT ON LEAVE"):
        present = "0.75"
    elif sc_upper.startswith("3/4P") or "3/4PRESENT" in st_upper:
        present = "0.75"
        if not is_on_leave:
            absent = "0.25"
    elif (
        sc_upper.startswith("1/2P")
        or sc_upper.startswith("1/2L")
        or "1/2PRESENT" in st_upper
        or "½PRESENT" in st_upper
        or "½P" in st_upper
    ):
        present = "0.50"
        if "1/4" in sc_upper or "¼" in sc_upper:
            absent = "0.25"
        elif "LOP" in sc_upper or not is_on_leave:
            absent = "0.50"
    elif sc_upper in ("A", "HOA", "WOA") or st_upper == "ABSENT":
        absent = "1.00"
    elif sc_upper.startswith("1/2A"):
        absent = "0.50"
    elif sc_upper.startswith("L(1/2") and ("1/4" in sc_upper or "¼" in sc_upper):
        absent = "0.25"
    elif sc_upper.startswith("L(1/2"):
        absent = "0.50"
    elif sc_upper.startswith("L(1/4"):
        absent = "0.75"

    return is_on_leave, weekly_off, holiday, present, absent


def load_department_lookup(cur):
    """Build case-insensitive department name -> department_id lookup."""
    cur.execute("SELECT department_id, department_f_name, department_s_name FROM departments;")
    dept_map = {}
    for did, fname, sname in cur.fetchall():
        for name in (fname, sname):
            if name:
                dept_map.setdefault(name.strip().lower(), did)
    return dept_map


def load_designation_lookup(cur):
    """Build case-insensitive designation name -> designation_id lookup."""
    cur.execute("SELECT designation_id, designations_name FROM designations;")
    desig_map = {}
    max_id = 1
    for did, name in cur.fetchall():
        if did and did > max_id:
            max_id = did
        if name:
            desig_map.setdefault(name.strip().lower(), did)
    return desig_map, max_id


def resolve_designation_id(cur, desig_name, desig_map, state):
    """Resolve designation_id or insert new designation if valid non-numeric title."""
    raw = (desig_name or "").strip()
    if not raw or raw.lower() == "none" or raw.isdigit():
        return None
    key = raw.lower()
    if key in desig_map:
        return desig_map[key]

    state["max_desig_id"] += 1
    new_id = state["max_desig_id"]
    cur.execute(
        "INSERT INTO designations (designation_id, designations_name) VALUES (%s, %s) ON CONFLICT DO NOTHING;",
        (new_id, raw),
    )
    desig_map[key] = new_id
    return new_id


def sync_employees_from_csv(cur, rows):
    """Insert missing CSV employees and backfill incomplete metadata on recent joiners."""
    dept_map = load_department_lookup(cur)
    desig_map, max_desig_id = load_designation_lookup(cur)
    desig_state = {"max_desig_id": max_desig_id}

    cur.execute(
        """
        SELECT employee_code::text, employee_id, employee_name, doj, department_id, designation, emp_id, emp_name, is_active
        FROM employees
        WHERE employee_code IS NOT NULL;
        """
    )
    db_emps = {str(r[0]).strip(): r for r in cur.fetchall()}

    cur.execute("SELECT COALESCE(MAX(employee_id), 0) FROM employees;")
    next_emp_id = cur.fetchone()[0] + 1

    csv_emps = {}
    for r in rows:
        ec = (r.get("Employee Code") or "").strip()
        if ec and ec not in csv_emps:
            csv_emps[ec] = {
                "name": (r.get("Employee Name") or "").strip(),
                "dept": (r.get("Department") or "").strip(),
                "desig": (r.get("Designation") or "").strip(),
                "doj": parse_csv_date(r.get("DOJ")),
            }

    inserted = 0
    repaired = 0
    emp_code_map = {ec: row[1] for ec, row in db_emps.items()}

    for ec, info in csv_emps.items():
        dept_id = dept_map.get(info["dept"].lower()) if info["dept"] else None
        desig_id = resolve_designation_id(cur, info["desig"], desig_map, desig_state)

        if ec not in db_emps:
            target_eid = next_emp_id
            next_emp_id += 1
            try:
                numeric_code = int(float(ec))
            except ValueError:
                numeric_code = target_eid

            cur.execute(
                """
                INSERT INTO employees (
                    employee_id, employee_code, employee_name, numeric_code, doj,
                    department_id, designation, status, emp_id, emp_name, is_active
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, 'Working', %s, %s, TRUE)
                ON CONFLICT (employee_id) DO UPDATE SET
                    employee_name = EXCLUDED.employee_name,
                    doj = COALESCE(employees.doj, EXCLUDED.doj),
                    department_id = COALESCE(employees.department_id, EXCLUDED.department_id),
                    designation = COALESCE(employees.designation, EXCLUDED.designation),
                    emp_id = COALESCE(employees.emp_id, EXCLUDED.emp_id),
                    emp_name = COALESCE(employees.emp_name, EXCLUDED.emp_name),
                    is_active = TRUE;
                """,
                (
                    target_eid,
                    numeric_code,
                    info["name"] or ec,
                    numeric_code,
                    info["doj"],
                    dept_id,
                    desig_id,
                    ec,
                    info["name"] or ec,
                ),
            )
            emp_code_map[ec] = target_eid
            inserted += 1
        else:
            _, eid, cur_name, cur_doj, cur_dept, cur_desig, cur_emp_id, cur_emp_name, cur_active = db_emps[ec]
            needs_name = (not cur_name) or cur_name.strip() == ec or cur_name.strip().isdigit()
            new_name = info["name"] if (needs_name and info["name"]) else None
            new_doj = info["doj"] if (cur_doj is None and info["doj"]) else None
            new_dept = dept_id if (cur_dept is None and dept_id is not None) else None
            new_desig = desig_id if (cur_desig is None and desig_id is not None) else None

            if new_name or new_doj or new_dept or new_desig or not cur_emp_id or not cur_emp_name:
                cur.execute(
                    """
                    UPDATE employees
                    SET employee_name = COALESCE(%s, employee_name),
                        doj = COALESCE(%s, doj),
                        department_id = COALESCE(%s, department_id),
                        designation = COALESCE(%s, designation),
                        emp_id = COALESCE(emp_id, %s),
                        emp_name = COALESCE(%s, emp_name, employee_name),
                        is_active = COALESCE(is_active, TRUE)
                    WHERE employee_id = %s;
                    """,
                    (new_name, new_doj, new_dept, new_desig, ec, new_name or info["name"] or None, eid),
                )
                repaired += 1

    print(f"Employees sync: {inserted} new joiners inserted, {repaired} existing joiners enriched.")
    return emp_code_map


def sync_csv(csv_path):
    """Ingest November CSV attendance logs into AUTOCRAT ENGINEERS."""
    print(f"Reading CSV: {csv_path}")
    with open(csv_path, "r", encoding="utf-8-sig", errors="replace") as f:
        rows = list(csv.DictReader(f))
    print(f"Total rows in CSV: {len(rows):,}")

    conn = psycopg2.connect(**DB_CONFIG)
    cur = conn.cursor()

    try:
        # 1. Sync new joiners & repair incomplete recent joiner metadata
        emp_code_map = sync_employees_from_csv(cur, rows)

        # 2. Remove existing 2026-11 records for idempotency
        cur.execute("SELECT COUNT(*) FROM attendance_logs WHERE TO_CHAR(attendance_date, 'YYYY-MM') = '2026-11';")
        prev_nov = cur.fetchone()[0]
        if prev_nov > 0:
            print(f"Removing {prev_nov:,} existing 2026-11 records for clean idempotency...")
            cur.execute("DELETE FROM attendance_logs WHERE TO_CHAR(attendance_date, 'YYYY-MM') = '2026-11';")

        # 3. Determine starting attendance_log_id
        cur.execute("SELECT COALESCE(MAX(attendance_log_id), 0) FROM attendance_logs;")
        next_log_id = cur.fetchone()[0] + 1
        print(f"Starting attendance_log_id at {next_log_id:,}")

        # 4. Bulk-load via COPY
        cols_sql = ", ".join(f'"{c}"' for c in PG_COLS)
        copy_sql = f"COPY attendance_logs ({cols_sql}) FROM STDIN WITH (FORMAT csv, DELIMITER E'\\t', NULL '\\N')"

        buf = io.StringIO()
        writer = csv.writer(buf, delimiter="\t", lineterminator="\n", quoting=csv.QUOTE_MINIMAL)
        loaded = 0
        batch_size = 5000

        for r in rows:
            adate = parse_csv_date(r.get("Attendance Date"))
            ec = (r.get("Employee Code") or "").strip()
            if not adate or not ec or ec not in emp_code_map:
                continue

            eid = emp_code_map[ec]
            att_status = (r.get("Att Status") or "").strip() or None
            status_code = (r.get("Status Code") or "").strip() or None
            leave_type = infer_leave_type(r.get("LeaveType"), status_code)
            leave_status_raw = (r.get("Leave Status") or "").strip()
            try:
                leave_status = str(float(leave_status_raw)) if leave_status_raw else None
            except ValueError:
                leave_status = None

            is_on_leave, weekly_off, holiday, present, absent = derive_flags(att_status, status_code, leave_type)
            punch_records = (r.get("Punch Records") or "").strip() or None

            record = [
                next_log_id,
                adate,
                adate,
                eid,
                parse_csv_time(r.get("Begin Time")),
                parse_csv_time(r.get("End Time")),
                parse_csv_time(r.get("In Time")),
                parse_csv_time(r.get("Out Time")),
                hhmm_to_minutes(r.get("Duration")),
                hhmm_to_minutes(r.get("TotalDuration")),
                hhmm_to_minutes(r.get("LateBy")),
                hhmm_to_minutes(r.get("EarlyBy")),
                hhmm_to_minutes(r.get("Over Time")),
                leave_type,
                leave_status,
                "true" if is_on_leave else "false",
                att_status,
                att_status,
                status_code,
                status_code,
                weekly_off,
                holiday,
                present,
                absent,
                punch_records,
            ]
            writer.writerow(["\\N" if v is None else str(v) for v in record])
            next_log_id += 1
            loaded += 1

            if loaded % batch_size == 0:
                buf.seek(0)
                cur.copy_expert(copy_sql, buf)
                buf = io.StringIO()
                writer = csv.writer(buf, delimiter="\t", lineterminator="\n", quoting=csv.QUOTE_MINIMAL)
                print(f"  Streamed {loaded:,} rows...")

        if buf.tell() > 0:
            buf.seek(0)
            cur.copy_expert(copy_sql, buf)
            print(f"  Streamed {loaded:,} rows...")

        conn.commit()
    except Exception:
        conn.rollback()
        raise

    # 5. Verify
    cur.execute(
        "SELECT COUNT(*), COUNT(DISTINCT employee_id), MIN(attendance_date), MAX(attendance_date) "
        "FROM attendance_logs WHERE TO_CHAR(attendance_date, 'YYYY-MM') = '2026-11';"
    )
    cnt, emp_cnt, min_d, max_d = cur.fetchone()
    print("\n=======================================================")
    print("AUTOCRAT ENGINEERS VERIFICATION:")
    print(f"November Logs Loaded: {cnt:,} across {emp_cnt} employees")
    print(f"Date Range:           {min_d} to {max_d}")
    cur.execute(
        "SELECT TO_CHAR(attendance_date, 'YYYY-MM') AS month, COUNT(*) "
        "FROM attendance_logs GROUP BY 1 ORDER BY 1;"
    )
    print("All months now in database:")
    for m, c in cur.fetchall():
        print(f"  {m}: {c:,} logs")
    print("=======================================================")

    cur.close()
    conn.close()


if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_CSV_PATH
    sync_csv(path)
