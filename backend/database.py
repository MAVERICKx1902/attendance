"""
Autocrat Attendance & HR Application - Database Manager (database.py)
Provides PostgreSQL & SQLite connection management, schema initialization, 
and 1:1 mapping for Candidates, Job Postings, Employees, and Attendance Records.
"""

import os
import sqlite3
import json

# PostgreSQL Configuration for AUTOCRAT ENGINEERS DB
DB_CONFIG = {
    "host": os.environ.get("PGHOST", "localhost"),
    "port": int(os.environ.get("PGPORT", 5432)),
    "dbname": os.environ.get("PGDATABASE", "AUTOCRAT ENGINEERS"),
    "user": os.environ.get("PGUSER", "postgres"),
    "password": os.environ.get("PGPASSWORD", "12345")
}
DB_FILE = os.path.join(os.path.dirname(__file__), "autocrat_attendance.db")

def get_connection():
    """Attempts PostgreSQL connection first to AUTOCRAT ENGINEERS, falls back to SQLite."""
    try:
        import psycopg2
        conn = psycopg2.connect(**DB_CONFIG)
        return conn, "postgresql"
    except Exception as e:
        conn = sqlite3.connect(DB_FILE)
        conn.row_factory = sqlite3.Row
        return conn, "sqlite"

def init_db():
    """Creates all required tables for Candidates, Job Postings, Employees, and Attendance."""
    conn, db_type = get_connection()
    cursor = conn.cursor()

    if db_type == "postgresql":
        # cursor.execute("DROP TABLE IF EXISTS employees CASCADE;")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS employees (
            id SERIAL PRIMARY KEY,
            emp_id VARCHAR(50) UNIQUE NOT NULL,
            emp_name VARCHAR(150) NOT NULL,
            email VARCHAR(150),
            phone VARCHAR(50),
            department VARCHAR(100) DEFAULT 'General',
            designation VARCHAR(100) DEFAULT 'Staff',
            joining_date DATE,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """)
        cursor.execute("ALTER TABLE employees ADD COLUMN IF NOT EXISTS emp_id VARCHAR(50);")
        cursor.execute("ALTER TABLE employees ADD COLUMN IF NOT EXISTS emp_name VARCHAR(150);")
        cursor.execute("ALTER TABLE employees ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;")
        cursor.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_employees_emp_id ON employees(emp_id);")

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS candidates (
            id SERIAL PRIMARY KEY,
            name VARCHAR(150) NOT NULL,
            email VARCHAR(150) NOT NULL,
            phone VARCHAR(50),
            position VARCHAR(150) NOT NULL,
            department VARCHAR(100),
            candidate_type VARCHAR(50) DEFAULT 'Experienced',
            stage VARCHAR(50) DEFAULT 'Applied',
            data JSONB,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS job_postings (
            id SERIAL PRIMARY KEY,
            title VARCHAR(150) NOT NULL,
            department VARCHAR(100),
            location VARCHAR(100) DEFAULT 'Bangalore',
            experience_range VARCHAR(100),
            status VARCHAR(50) DEFAULT 'Open',
            skills TEXT,
            description TEXT,
            positions INT DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS employees (
            id SERIAL PRIMARY KEY,
            emp_code VARCHAR(50) UNIQUE NOT NULL,
            name VARCHAR(150) NOT NULL,
            email VARCHAR(150) UNIQUE NOT NULL,
            department VARCHAR(100),
            designation VARCHAR(100),
            joining_date DATE,
            salary NUMERIC(12, 2),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            emp_id VARCHAR(50),
            email VARCHAR(150) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            full_name VARCHAR(150),
            role VARCHAR(50) NOT NULL DEFAULT 'employee',
            department_code VARCHAR(50) DEFAULT 'General',
            is_active BOOLEAN DEFAULT TRUE,
            last_login TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """)
        # Ensure Suhas and default HR/Admin users are present in PostgreSQL
        cursor.execute("""
        INSERT INTO users (email, password_hash, full_name, role, department_code, is_active)
        VALUES 
            ('suhas@autocratengineers.in', '12345', 'Suhas', 'hr', '22-HR', TRUE),
            ('anuraj@autocratengineers.in', '12345', 'K AnuRaj', 'hr', '22-HR', TRUE),
            ('priyadarshini@autocratengineers.in', '12345', 'Priyadarshini', 'hr', '22-HR', TRUE),
            ('swathi@autocratengineers.in', '12345', 'Swathi A', 'admin', '20-Admin', TRUE),
            ('bala@autocratengineers.in', '12345', 'Balachander R', 'admin', '20-Admin', TRUE)
        ON CONFLICT (email) DO UPDATE SET
            password_hash = EXCLUDED.password_hash,
            full_name = EXCLUDED.full_name,
            role = EXCLUDED.role,
            is_active = TRUE;
        """)
    else:
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS candidates (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT,
            position TEXT NOT NULL,
            department TEXT,
            candidate_type TEXT DEFAULT 'Experienced',
            stage TEXT DEFAULT 'Applied',
            data TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS job_postings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            department TEXT,
            location TEXT DEFAULT 'Bangalore',
            experience_range TEXT,
            status TEXT DEFAULT 'Open',
            skills TEXT,
            description TEXT,
            positions INTEGER DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS employees (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            emp_code TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            department TEXT,
            designation TEXT,
            joining_date TEXT,
            salary REAL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            emp_id TEXT,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            full_name TEXT,
            role TEXT NOT NULL DEFAULT 'employee',
            department_code TEXT DEFAULT 'General',
            is_active INTEGER DEFAULT 1,
            last_login TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """)
        cursor.execute("""
        INSERT INTO users (id, email, password_hash, full_name, role, department_code, is_active)
        VALUES 
            ('suhas-uuid', 'suhas@autocratengineers.in', '12345', 'Suhas', 'hr', '22-HR', 1),
            ('anuraj-uuid', 'anuraj@autocratengineers.in', '12345', 'K AnuRaj', 'hr', '22-HR', 1),
            ('priya-uuid', 'priyadarshini@autocratengineers.in', '12345', 'Priyadarshini', 'hr', '22-HR', 1),
            ('swathi-uuid', 'swathi@autocratengineers.in', '12345', 'Swathi A', 'admin', '20-Admin', 1),
            ('bala-uuid', 'bala@autocratengineers.in', '12345', 'Balachander R', 'admin', '20-Admin', 1)
        ON CONFLICT (email) DO UPDATE SET
            password_hash = excluded.password_hash,
            full_name = excluded.full_name,
            role = excluded.role,
            is_active = 1;
        """)

    conn.commit()
    conn.close()
    print(f"[Database Engine] Initialized successfully ({db_type}).")

def fetch_all_candidates():
    conn, db_type = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM candidates ORDER BY id DESC;")
    rows = cursor.fetchall()
    candidates = []
    for r in rows:
        if db_type == "postgresql":
            c_dict = {
                "id": r[0], "name": r[1], "email": r[2], "phone": r[3],
                "position": r[4], "department": r[5], "candidate_type": r[6], "stage": r[7]
            }
        else:
            c_dict = dict(r)
        candidates.append(c_dict)
    conn.close()
    return candidates

def insert_candidate(c_data):
    conn, db_type = get_connection()
    cursor = conn.cursor()
    name = c_data.get('name', '')
    email = c_data.get('email', '')
    phone = c_data.get('phone_number') or c_data.get('phone', '')
    position = c_data.get('designation') or c_data.get('position', 'Applicant')
    dept = c_data.get('department', 'Engineering')
    ctype = c_data.get('candidate_type', 'Experienced')
    stage = c_data.get('stage', 'Applied')
    extra_json = json.dumps(c_data)

    if db_type == "postgresql":
        cursor.execute("""
            INSERT INTO candidates (name, email, phone, position, department, candidate_type, stage, data)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING id;
        """, (name, email, phone, position, dept, ctype, stage, extra_json))
        new_id = cursor.fetchone()[0]
    else:
        cursor.execute("""
            INSERT INTO candidates (name, email, phone, position, department, candidate_type, stage, data)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?);
        """, (name, email, phone, position, dept, ctype, stage, extra_json))
        new_id = cursor.lastrowid

    conn.commit()
    conn.close()
    return new_id

def update_candidate_stage_db(candidate_id, new_stage):
    conn, db_type = get_connection()
    cursor = conn.cursor()
    if db_type == "postgresql":
        cursor.execute("UPDATE candidates SET stage = %s WHERE id = %s;", (new_stage, candidate_id))
    else:
        cursor.execute("UPDATE candidates SET stage = ? WHERE id = ?;", (new_stage, candidate_id))
    conn.commit()
    conn.close()
    return True

def fetch_all_job_postings():
    conn, db_type = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM job_postings ORDER BY id DESC;")
    rows = cursor.fetchall()
    jobs = []
    for r in rows:
        if db_type == "postgresql":
            j_dict = {
                "id": r[0], "title": r[1], "department": r[2], "location": r[3],
                "experience_range": r[4], "status": r[5], "skills": r[6], "description": r[7], "positions": r[8]
            }
        else:
            j_dict = dict(r)
        jobs.append(j_dict)
    conn.close()
    return jobs

def insert_job_posting(j_data):
    conn, db_type = get_connection()
    cursor = conn.cursor()
    title = j_data.get('title', '')
    dept = j_data.get('department', '')
    loc = j_data.get('location', 'Bangalore')
    exp = j_data.get('experience_range', '')
    status = j_data.get('status', 'Open')
    skills = j_data.get('skills', '')
    desc = j_data.get('description', '')
    pos = j_data.get('positions', 1)

    if db_type == "postgresql":
        cursor.execute("""
            INSERT INTO job_postings (title, department, location, experience_range, status, skills, description, positions)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING id;
        """, (title, dept, loc, exp, status, skills, desc, pos))
        new_id = cursor.fetchone()[0]
    else:
        cursor.execute("""
            INSERT INTO job_postings (title, department, location, experience_range, status, skills, description, positions)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?);
        """, (title, dept, loc, exp, status, skills, desc, pos))
        new_id = cursor.lastrowid

    conn.commit()
    conn.close()
    return new_id

# Initialize schema
try:
    init_db()
except Exception as err:
    print(f"[Database Notice] {err}")
# --- RBAC User Authentication & Role Management ---

def authenticate_user_db(email, password):
    """Authenticates user against PostgreSQL/SQLite users table."""
    conn, db_type = get_connection()
    cursor = conn.cursor()
    
    if db_type == "postgresql":
        cursor.execute("SELECT id, email, role, is_active FROM users WHERE LOWER(email) = LOWER(%s) AND password_hash = %s;", (email, password))
        row = cursor.fetchone()
        conn.close()
        if row and row[3]:
            return {"id": str(row[0]), "email": row[1], "role": row[2], "is_active": row[3]}
    else:
        cursor.execute("SELECT id, email, role, is_active FROM users WHERE LOWER(email) = LOWER(?) AND password_hash = ?;", (email, password))
        row = cursor.fetchone()
        conn.close()
        if row and row['is_active']:
            return {"id": str(row['id']), "email": row['email'], "role": row['role'], "is_active": True}
            
    return None

def fetch_all_users_db():
    """Returns all registered users in DB."""
    conn, db_type = get_connection()
    cursor = conn.cursor()
    users = []
    
    if db_type == "postgresql":
        cursor.execute("SELECT id, email, role, is_active, created_at FROM users ORDER BY created_at DESC;")
        rows = cursor.fetchall()
        for r in rows:
            users.append({"id": str(r[0]), "email": r[1], "role": r[2], "is_active": r[3], "created_at": str(r[4])})
    else:
        cursor.execute("SELECT id, email, role, is_active, created_at FROM users ORDER BY created_at DESC;")
        rows = cursor.fetchall()
        for r in rows:
            users.append(dict(r))
            
    conn.close()
    return users


def fetch_db_attendance_matrix():
    """Queries PostgreSQL database for employees, daily attendance summary, and leave balances, returning UI-ready attendance matrix JSON."""
    conn, db_type = get_connection()
    cursor = conn.cursor()

    # 1. Fetch Employees
    if db_type == "postgresql":
        cursor.execute("SELECT emp_id, emp_name, department, COALESCE(status, 'Working') FROM employees WHERE is_active = TRUE ORDER BY emp_id;")
        emp_rows = cursor.fetchall()
        employees = [{"emp_id": str(r[0]), "emp_name": str(r[1]), "department": str(r[2] or 'General'), "status": str(r[3] or 'Working')} for r in emp_rows]
    else:
        cursor.execute("SELECT emp_id, emp_name, department FROM employees WHERE is_active = 1 ORDER BY emp_id;")
        emp_rows = cursor.fetchall()
        employees = [{"emp_id": str(r['emp_id']), "emp_name": str(r['emp_name']), "department": str(r['department'] or 'General'), "status": 'Working'} for r in emp_rows]

    if not employees:
        conn.close()
        return None

    # 2. Fetch All Attendance Dates & Daily Summary Logs
    if db_type == "postgresql":
        cursor.execute("SELECT DISTINCT attendance_date FROM daily_attendance_summary ORDER BY attendance_date;")
        all_dates = [str(r[0]) for r in cursor.fetchall()]

        cursor.execute("SELECT emp_id, attendance_date, status FROM daily_attendance_summary;")
        att_rows = cursor.fetchall()
    else:
        cursor.execute("SELECT DISTINCT attendance_date FROM daily_attendance_summary ORDER BY attendance_date;")
        all_dates = [str(r['attendance_date']) for r in cursor.fetchall()]

        cursor.execute("SELECT emp_id, attendance_date, status FROM daily_attendance_summary;")
        att_rows = cursor.fetchall()

    att_lookup = {}
    emp_max_dates = {}
    for r in att_rows:
        eid = str(r[0] if db_type == "postgresql" else r['emp_id'])
        adate = str(r[1] if db_type == "postgresql" else r['attendance_date'])
        astatus = str(r[2] if db_type == "postgresql" else r['status'])
        att_lookup[f"{eid}_{adate}"] = astatus
        if eid not in emp_max_dates or adate > emp_max_dates[eid]:
            emp_max_dates[eid] = adate

    # 3. Fetch Leave Balances
    leave_balances = {}
    if db_type == "postgresql":
        cursor.execute("SELECT emp_id, pl_total, cl_total, sl_total, lwp_used FROM leave_balances WHERE year = 2026;")
        lb_rows = cursor.fetchall()
        for r in lb_rows:
            eid_clean = str(r[0]).lower().replace(' ', '')
            leave_balances[eid_clean] = {"pl": float(r[1] or 0), "cl": float(r[2] or 0), "sl": float(r[3] or 0), "lop": float(r[4] or 0)}
    else:
        cursor.execute("SELECT emp_id, pl_total, cl_total, sl_total, lwp_used FROM leave_balances WHERE year = 2026;")
        lb_rows = cursor.fetchall()
        for r in lb_rows:
            eid_clean = str(r['emp_id']).lower().replace(' ', '')
            leave_balances[eid_clean] = {"pl": float(r['pl_total'] or 0), "cl": float(r['cl_total'] or 0), "sl": float(r['sl_total'] or 0), "lop": float(r['lwp_used'] or 0)}

    # 4. Construct Matrix & Summary Rows
    matrix = []
    summary = []
    for emp in employees:
        eid = emp['emp_id']
        row = {"emp_id": eid, "emp_name": emp['emp_name'], "department": emp['department']}
        p_count = 0; a_count = 0; hd_count = 0; h_count = 0; wo_count = 0
        emp_cutoff = emp_max_dates.get(eid)
        for d in all_dates:
            st = att_lookup.get(f"{eid}_{d}")
            if st is None:
                if emp_cutoff and d > emp_cutoff:
                    st = '-'
                else:
                    st = 'A'
            row[d] = st
            if st == "P": p_count += 1
            elif st == "A": a_count += 1
            elif st in ["1/2P", "HD"]: hd_count += 1
            elif st == "HO": h_count += 1
            elif st == "WO": wo_count += 1

        matrix.append(row)
        summary.append({
            "emp_id": eid,
            "emp_name": emp['emp_name'],
            "department": emp['department'],
            "Total Days": len(all_dates),
            "Present (P)": p_count,
            "Absent (A)": a_count,
            "Half Day (HD)": hd_count,
            "Holidays (H)": h_count,
            "Week Off (WO)": wo_count,
            "Attendance %": round((p_count / (len(all_dates) or 1)) * 100, 1)
        })

    conn.close()
    month_label = "2026 Attendance"
    if all_dates:
        min_ym = all_dates[0][:7]
        max_ym = all_dates[-1][:7]
        if min_ym == max_ym:
            try:
                month_label = pd.to_datetime(min_ym + "-01").strftime("%B %Y")
            except:
                month_label = min_ym
        else:
            try:
                m1 = pd.to_datetime(min_ym + "-01").strftime("%B %Y")
                m2 = pd.to_datetime(max_ym + "-01").strftime("%B %Y")
                month_label = f"{m1} - {m2}"
            except:
                month_label = f"{min_ym} to {max_ym}"

    return {
        "matrix": matrix,
        "summary": summary,
        "allDates": all_dates,
        "leaveBalances": leave_balances,
        "daily": [],
        "config": {"company_name": "Autocrat Solutions", "month": month_label}
    }


def sync_attendance_dataset_db(res):
    """Syncs processed attendance result (employees, daily_attendance_summary, leave_balances) into PostgreSQL database."""
    summary_df = res.get('summary')
    matrix_df = res.get('matrix')
    leave_bals = res.get('leaveBalances', {})

    conn, db_type = get_connection()
    cursor = conn.cursor()

    if summary_df is not None:
        for _, row in summary_df.iterrows():
            emp_id = str(row['emp_id']).strip().replace('.0', '')
            emp_name = str(row['emp_name']).strip()
            dept = str(row['department']).strip() if pd.notna(row['department']) else 'General'

            if db_type == 'postgresql':
                cursor.execute("""
                    INSERT INTO employees (emp_id, emp_name, department, is_active)
                    VALUES (%s, %s, %s, TRUE)
                    ON CONFLICT (emp_id) DO UPDATE SET
                        emp_name = EXCLUDED.emp_name,
                        department = EXCLUDED.department;
                """, (emp_id, emp_name, dept))

    if leave_bals:
        for code_clean, b in leave_bals.items():
            if db_type == 'postgresql':
                cursor.execute("""
                    INSERT INTO leave_balances (emp_id, year, pl_total, pl_used, cl_total, cl_used, sl_total, sl_used, lwp_used)
                    VALUES (%s, 2026, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (emp_id, year) DO UPDATE SET
                        pl_total = EXCLUDED.pl_total,
                        cl_total = EXCLUDED.cl_total,
                        sl_total = EXCLUDED.sl_total;
                """, (code_clean, b.get('pl', 12.0), 0.0, b.get('cl', 12.0), 0.0, b.get('sl', 12.0), 0.0, b.get('lop', 0.0)))

    if matrix_df is not None:
        date_cols = [c for c in matrix_df.columns if c not in ['emp_id', 'emp_name', 'department']]
        for _, row in matrix_df.iterrows():
            emp_id = str(row['emp_id']).strip().replace('.0', '')
            for d in date_cols:
                status_val = str(row[d]).strip() if pd.notna(row[d]) else 'A'
                if not status_val or status_val == 'nan': status_val = 'A'
                if db_type == 'postgresql':
                    cursor.execute("""
                        INSERT INTO daily_attendance_summary (emp_id, attendance_date, status)
                        VALUES (%s, %s, %s)
                        ON CONFLICT (emp_id, attendance_date) DO UPDATE SET
                            status = EXCLUDED.status;
                    """, (emp_id, d, status_val))

    conn.commit()
    conn.close()
