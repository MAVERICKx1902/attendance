-- =============================================================================
-- AUTOCRAT ATTENDANCE & LEAVE MANAGEMENT SYSTEM - COMPLETE POSTGRESQL SCHEMA
-- Target Database: autocrat_attendance_db
-- Compatibility: PostgreSQL 12+, pgAdmin 4 Query Tool
-- Author: Autocrat Engineering Team
-- =============================================================================

-- Enable UUID extension for secure random user IDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -----------------------------------------------------------------------------
-- 1. DEPARTMENTS & ORGANIZATIONAL STRUCTURE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    dept_code VARCHAR(50) UNIQUE NOT NULL,
    dept_name VARCHAR(150) NOT NULL,
    hod_email VARCHAR(150),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 2. EMPLOYEES DIRECTORY WITH HOD, BOSS & ORGANIZATIONAL HIERARCHY
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS employees (
    id SERIAL PRIMARY KEY,
    emp_id VARCHAR(50) UNIQUE NOT NULL,
    emp_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE,
    phone VARCHAR(50),
    department_id VARCHAR(50) REFERENCES departments(dept_code) ON DELETE SET NULL,
    department VARCHAR(100) DEFAULT 'General',
    designation VARCHAR(100) DEFAULT 'Staff', -- e.g., 'Director / Boss', 'Head of Department (HOD)', 'HR Manager', 'Engineer'
    joining_date DATE,
    is_hod BOOLEAN DEFAULT FALSE,
    manager_emp_id VARCHAR(50) REFERENCES employees(emp_id) ON DELETE SET NULL, -- Reports to HOD or Boss
    system_role VARCHAR(50) DEFAULT 'employee' CHECK (system_role IN ('boss', 'admin', 'hr', 'hod', 'manager', 'viewer', 'employee')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 3. USERS & ROLE-BASED ACCESS CONTROL (RBAC)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    emp_id VARCHAR(50) UNIQUE REFERENCES employees(emp_id) ON DELETE CASCADE,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150),
    role VARCHAR(50) NOT NULL DEFAULT 'employee' CHECK (role IN ('boss', 'admin', 'hr', 'hod', 'manager', 'viewer', 'employee')),
    department_code VARCHAR(50) REFERENCES departments(dept_code) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Migrations for existing user tables
ALTER TABLE users ADD COLUMN IF NOT EXISTS emp_id VARCHAR(50);
ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name VARCHAR(150);
ALTER TABLE users ADD COLUMN IF NOT EXISTS department_code VARCHAR(50);
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- -----------------------------------------------------------------------------
-- 4. DAILY ATTENDANCE SUMMARY & MATRIX LOGS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS daily_attendance_summary (
    id SERIAL PRIMARY KEY,
    emp_id VARCHAR(50) REFERENCES employees(emp_id) ON DELETE CASCADE,
    attendance_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'A' CHECK (status IN ('P', 'A', '1/2P', '3/4P', 'HO', 'WO', 'PL', 'CL', 'SL', '-')),
    first_punch_in TIME,
    last_punch_out TIME,
    total_hours NUMERIC(4,2) DEFAULT 0.00,
    is_late BOOLEAN DEFAULT FALSE,
    is_half_day BOOLEAN DEFAULT FALSE,
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_emp_date UNIQUE (emp_id, attendance_date)
);

-- -----------------------------------------------------------------------------
-- 5. RAW BIOMETRIC PUNCH LOGS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS raw_punch_logs (
    id SERIAL PRIMARY KEY,
    emp_id VARCHAR(50) REFERENCES employees(emp_id) ON DELETE CASCADE,
    punch_date DATE NOT NULL,
    punch_timestamp TIMESTAMP NOT NULL,
    punch_type VARCHAR(10) CHECK (punch_type IN ('IN', 'OUT', 'CHECK')),
    duration INT DEFAULT 0, -- Duration in minutes (e.g., 510 = 8h 30m)
    device_id VARCHAR(50) DEFAULT 'BIOMETRIC_01',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 6. LEAVE TYPES & BALANCES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS leave_types (
    id SERIAL PRIMARY KEY,
    leave_code VARCHAR(20) UNIQUE NOT NULL,
    leave_name VARCHAR(100) NOT NULL,
    annual_quota NUMERIC(4,1) DEFAULT 12.0,
    carry_forward_limit NUMERIC(4,1) DEFAULT 5.0
);

CREATE TABLE IF NOT EXISTS leave_balances (
    id SERIAL PRIMARY KEY,
    emp_id VARCHAR(50) REFERENCES employees(emp_id) ON DELETE CASCADE,
    year INT NOT NULL DEFAULT 2026,
    pl_total NUMERIC(4,1) DEFAULT 12.0,
    pl_used NUMERIC(4,1) DEFAULT 0.0,
    cl_total NUMERIC(4,1) DEFAULT 10.0,
    cl_used NUMERIC(4,1) DEFAULT 0.0,
    sl_total NUMERIC(4,1) DEFAULT 8.0,
    sl_used NUMERIC(4,1) DEFAULT 0.0,
    lwp_used NUMERIC(4,1) DEFAULT 0.0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_emp_year UNIQUE (emp_id, year)
);

-- -----------------------------------------------------------------------------
-- 7. LEAVE AUDIT LOGS & MANUAL OVERRIDES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS leave_audit_logs (
    id SERIAL PRIMARY KEY,
    emp_id VARCHAR(50) REFERENCES employees(emp_id) ON DELETE CASCADE,
    leave_type VARCHAR(20) NOT NULL CHECK (leave_type IN ('PL', 'CL', 'SL', 'LWP')),
    leave_value NUMERIC(4,1) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    logged_by VARCHAR(150) DEFAULT 'System Admin',
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 8. COMPANY HOLIDAYS & SHIFT RULES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS company_holidays (
    id SERIAL PRIMARY KEY,
    holiday_date DATE UNIQUE NOT NULL,
    holiday_name VARCHAR(150) NOT NULL,
    is_optional BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS attendance_rules (
    id SERIAL PRIMARY KEY,
    rule_key VARCHAR(100) UNIQUE NOT NULL,
    rule_value VARCHAR(255) NOT NULL,
    description TEXT
);

-- -----------------------------------------------------------------------------
-- 9. PERFORMANCE OPTIMIZATION INDEXES
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_employees_emp_id ON employees(emp_id);
CREATE INDEX IF NOT EXISTS idx_employees_dept ON employees(department_id);
CREATE INDEX IF NOT EXISTS idx_attendance_emp_date ON daily_attendance_summary(emp_id, attendance_date);
CREATE INDEX IF NOT EXISTS idx_punch_emp_time ON raw_punch_logs(emp_id, punch_timestamp);
CREATE INDEX IF NOT EXISTS idx_leave_audit_emp ON leave_audit_logs(emp_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- -----------------------------------------------------------------------------
-- 10. DEFAULT INITIAL SEED DATA WITH ORGANIZATIONAL ROLES
-- -----------------------------------------------------------------------------

-- SEED DEPARTMENTS
INSERT INTO departments (dept_code, dept_name)
VALUES 
    ('ENG', 'Engineering'),
    ('HR', 'Human Resources'),
    ('OPS', 'Operations'),
    ('SALES', 'Sales & Marketing'),
    ('FIN', 'Finance & Accounting')
ON CONFLICT (dept_code) DO NOTHING;

-- SEED HIERARCHICAL RBAC TEST USERS (Boss, HOD, HR, Employee, Viewer)
INSERT INTO users (email, password_hash, full_name, role)
VALUES 
    ('suhas@autocratengineers.in', '12345', 'Suhas', 'hr'),
    ('boss@autocrat.com', 'boss123', 'Executive Director / Boss', 'boss'),
    ('admin@autocrat.com', 'admin123', 'System Administrator', 'admin'),
    ('hr@autocrat.com', 'hr123', 'HR Manager', 'hr'),
    ('hod.eng@autocrat.com', 'hod123', 'Head of Engineering (HOD)', 'hod'),
    ('employee@autocrat.com', 'emp123', 'Staff Engineer', 'employee'),
    ('viewer@autocrat.com', 'viewer123', 'Auditor User', 'viewer')
ON CONFLICT (email) DO UPDATE SET 
    full_name = EXCLUDED.full_name,
    password_hash = EXCLUDED.password_hash,
    role = EXCLUDED.role;

-- SEED ATTENDANCE SYSTEM RULES
INSERT INTO attendance_rules (rule_key, rule_value, description)
VALUES 
    ('full_day_hours', '8.5', 'Minimum hours required for full day present'),
    ('half_day_hours', '4.5', 'Minimum hours required for half day present'),
    ('three_quarter_day_hours', '5.0', 'Minimum hours required for 3/4 day present'),
    ('late_threshold_time', '09:30:00', 'Punches after this time marked late'),
    ('weekly_off_day', 'Sunday', 'Default weekly off day')
ON CONFLICT (rule_key) DO NOTHING;
