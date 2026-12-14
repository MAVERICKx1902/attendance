-- ============================================================
-- HMS Tracker / Autocrat Attendance — Supabase schema
-- Matches public/processed_hr_data.json produced by process_hr_data.py
--   employees:      { emp_id, emp_code, emp_name, department, designation, doj, status }
--   departments:    { department_id, department_name }
--   leaveBalances:  { emp_id, pl, cl, sl, ...extra }
--   attendanceLogs: { emp_id, date, in_time, out_time, duration,
--                     detailed_status_code, status, p1_status, p2_status, p3_status }
-- ============================================================

-- Departments Table (lookup populated from JSON)
CREATE TABLE IF NOT EXISTS public.departments (
    department_id INTEGER PRIMARY KEY,
    department_name TEXT NOT NULL
);

-- Employees Table
CREATE TABLE IF NOT EXISTS public.employees (
    emp_id TEXT PRIMARY KEY,
    emp_code TEXT,
    emp_name TEXT NOT NULL,
    department TEXT,
    designation TEXT,
    doj DATE,
    status TEXT DEFAULT 'Working',
    report_to_id TEXT,
    manager_name TEXT
);
-- Migration for existing DBs created with the old schema (no status col)
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'employees' AND column_name = 'status'
    ) THEN
        ALTER TABLE public.employees ADD COLUMN status TEXT DEFAULT 'Working';
    END IF;
END $$;

-- Leave Balances Table
-- JSON carries remaining balances as pl / cl / sl, so keep simple columns
-- plus legacy *_total columns for backwards compatibility.
CREATE TABLE IF NOT EXISTS public.leave_balances (
    emp_id TEXT PRIMARY KEY REFERENCES public.employees(emp_id) ON DELETE CASCADE,
    pl NUMERIC DEFAULT 0,
    cl NUMERIC DEFAULT 0,
    sl NUMERIC DEFAULT 0,
    pl_total NUMERIC DEFAULT 0,
    pl_remaining NUMERIC DEFAULT 0,
    cl_total NUMERIC DEFAULT 0,
    cl_remaining NUMERIC DEFAULT 0,
    sl_total NUMERIC DEFAULT 0,
    sl_remaining NUMERIC DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT now()
);
-- Migration: add short columns if DB was created with old schema
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='leave_balances' AND column_name='pl') THEN
        ALTER TABLE public.leave_balances ADD COLUMN pl NUMERIC DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='leave_balances' AND column_name='cl') THEN
        ALTER TABLE public.leave_balances ADD COLUMN cl NUMERIC DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='leave_balances' AND column_name='sl') THEN
        ALTER TABLE public.leave_balances ADD COLUMN sl NUMERIC DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='leave_balances' AND column_name='updated_at') THEN
        ALTER TABLE public.leave_balances ADD COLUMN updated_at TIMESTAMPTZ DEFAULT now();
    END IF;
END $$;

-- Attendance Logs Table
CREATE TABLE IF NOT EXISTS public.attendance_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    emp_id TEXT REFERENCES public.employees(emp_id) ON DELETE CASCADE,
    attendance_date DATE NOT NULL,
    in_time TEXT,
    out_time TEXT,
    duration TEXT,
    detailed_status_code TEXT,
    status_code TEXT,
    status TEXT,
    p1_status TEXT,
    p2_status TEXT,
    p3_status TEXT,
    UNIQUE(emp_id, attendance_date)
);
-- Migration: punch-split columns for DBs created with old schema
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='attendance_logs' AND column_name='p1_status') THEN
        ALTER TABLE public.attendance_logs ADD COLUMN p1_status TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='attendance_logs' AND column_name='p2_status') THEN
        ALTER TABLE public.attendance_logs ADD COLUMN p2_status TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='attendance_logs' AND column_name='p3_status') THEN
        ALTER TABLE public.attendance_logs ADD COLUMN p3_status TEXT;
    END IF;
END $$;

-- Indexes for fast querying
CREATE INDEX IF NOT EXISTS idx_attendance_logs_emp_date ON public.attendance_logs(emp_id, attendance_date);
CREATE INDEX IF NOT EXISTS idx_attendance_logs_date ON public.attendance_logs(attendance_date);
CREATE INDEX IF NOT EXISTS idx_employees_department ON public.employees(department);
CREATE INDEX IF NOT EXISTS idx_employees_status ON public.employees(status);

-- Security (RLS)
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_logs ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated/anon read & write for now (can tighten later)
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='departments' AND policyname='Enable all access') THEN
        CREATE POLICY "Enable all access" ON public.departments FOR ALL USING (true) WITH CHECK (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='employees' AND policyname='Enable all access') THEN
        CREATE POLICY "Enable all access" ON public.employees FOR ALL USING (true) WITH CHECK (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='leave_balances' AND policyname='Enable all access') THEN
        CREATE POLICY "Enable all access" ON public.leave_balances FOR ALL USING (true) WITH CHECK (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='attendance_logs' AND policyname='Enable all access') THEN
        CREATE POLICY "Enable all access" ON public.attendance_logs FOR ALL USING (true) WITH CHECK (true);
    END IF;
END $$;
