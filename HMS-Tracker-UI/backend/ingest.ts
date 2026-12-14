import * as fs from 'fs';
import * as path from 'path';
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config(); // also pick up ../.env / cwd .env if present

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || '';

// Primary source: pre-parsed JSON from process_hr_data.py (fast, ~28MB).
// Falls back to legacy Excel path only if JSON is missing and EXCEL_FILE_PATH is set.
const JSON_PATH =
    process.env.JSON_PATH ||
    path.resolve(__dirname, '../public/processed_hr_data.json');
const EXCEL_PATH =
    process.env.EXCEL_FILE_PATH ||
    path.resolve(__dirname, '../public/Latest_Employee.dump_18-09-2026.xlsx');

const DRY_RUN = process.argv.includes('--dry-run') || process.env.DRY_RUN === '1';
const BATCH_SIZE = Number(process.env.BATCH_SIZE || 1000);

interface ProcessedPayload {
    employees: any[];
    departments: any[];
    designations: any[];
    leaveBalances: any[];
    attendanceLogs: any[];
}

function cleanStr(v: any, maxLen = 50): string {
    if (v === null || v === undefined) return '';
    const s = String(v).trim();
    return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function cleanDate(v: any): string | null {
    if (!v) return null;
    const s = String(v).slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

function mapEmployee(e: any) {
    return {
        emp_id: String(e.emp_id),
        emp_code: e.emp_code ? String(e.emp_code) : String(e.emp_id),
        emp_name: e.emp_name ? String(e.emp_name) : String(e.emp_id),
        department: e.department ? String(e.department) : 'General',
        designation: e.designation ? String(e.designation) : 'Staff',
        doj: cleanDate(e.doj),
        status: e.status ? String(e.status) : 'Working',
    };
}

function mapLeaveBalance(b: any) {
    const num = (v: any) => {
        const n = Number(v);
        return isNaN(n) ? 0 : n;
    };
    const pl = num(b.pl ?? b.pl_remaining ?? b.pl_total ?? 0);
    const cl = num(b.cl ?? b.cl_remaining ?? b.cl_total ?? 0);
    const sl = num(b.sl ?? b.sl_remaining ?? b.sl_total ?? 0);
    return {
        emp_id: String(b.emp_id),
        pl, cl, sl,
        pl_total: num(b.pl_total ?? pl),
        pl_remaining: num(b.pl_remaining ?? pl),
        cl_total: num(b.cl_total ?? cl),
        cl_remaining: num(b.cl_remaining ?? cl),
        sl_total: num(b.sl_total ?? sl),
        sl_remaining: num(b.sl_remaining ?? sl),
        updated_at: new Date().toISOString(),
    };
}

function mapAttendanceLog(l: any) {
    const date = cleanDate(l.date || l.attendance_date);
    if (!l.emp_id || !date) return null;
    return {
        emp_id: String(l.emp_id),
        attendance_date: date,
        in_time: cleanStr(l.in_time, 16),
        out_time: cleanStr(l.out_time, 16),
        duration: cleanStr(l.duration, 16),
        detailed_status_code: cleanStr(l.detailed_status_code ?? l.status, 32),
        status_code: cleanStr(l.status_code ?? l.status, 32),
        status: cleanStr(l.status, 32),
        p1_status: cleanStr(l.p1_status, 16),
        p2_status: cleanStr(l.p2_status, 16),
        p3_status: cleanStr(l.p3_status, 16),
    };
}

async function upsertBatches(supabase: any, table: string, rows: any[], onConflict: string, label: string) {
    let done = 0;
    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
        const batch = rows.slice(i, i + BATCH_SIZE);
        if (DRY_RUN) {
            done += batch.length;
            continue;
        }
        const { error } = await supabase.from(table).upsert(batch, { onConflict });
        if (error) {
            console.error(`[${label}] batch ${i}-${i + batch.length} error:`, error.message);
        } else {
            done += batch.length;
            console.log(`[${label}] upserted ${done}/${rows.length}`);
        }
    }
    return done;
}

async function ingestFromJson() {
    console.log('Reading processed payload from:', JSON_PATH);
    if (!fs.existsSync(JSON_PATH)) {
        console.error(`JSON not found at ${JSON_PATH}. Run process_hr_data.py first, or set JSON_PATH.`);
        if (fs.existsSync(EXCEL_PATH)) {
            console.error(`(Legacy Excel ingest removed — Excel found at ${EXCEL_PATH} but JSON ingest is required. Run: python3 process_hr_data.py)`);
        }
        process.exit(1);
    }

    const raw: ProcessedPayload = JSON.parse(fs.readFileSync(JSON_PATH, 'utf-8'));
    console.log(
        `Payload: ${raw.employees?.length ?? 0} employees, ` +
        `${raw.departments?.length ?? 0} departments, ` +
        `${raw.leaveBalances?.length ?? 0} leave balances, ` +
        `${raw.attendanceLogs?.length ?? 0} attendance logs`
    );

    const employees = (raw.employees || [])
        .filter((e) => e && e.emp_id)
        .map(mapEmployee);
    const departments = (raw.departments || [])
        .filter((d) => d && d.department_id != null)
        .map((d) => ({
            department_id: Number(d.department_id),
            department_name: String(d.department_name),
        }))
        .filter((d) => !isNaN(d.department_id));
    const leaveBalances = (raw.leaveBalances || [])
        .filter((b) => b && b.emp_id)
        .map(mapLeaveBalance);
    const attendanceLogs = (raw.attendanceLogs || [])
        .map(mapAttendanceLog)
        .filter((l): l is NonNullable<typeof l> => l !== null);

    console.log(
        `Mapped: ${employees.length} employees, ${departments.length} departments, ` +
        `${leaveBalances.length} leave balances, ${attendanceLogs.length} attendance logs`
    );
    if (leaveBalances.length === 0) {
        console.warn('NOTE: leaveBalances is empty in this payload — skipping that table (nothing to upsert).');
    }

    if (DRY_RUN) {
        console.log('DRY RUN — no DB writes. Showing samples:');
        console.log('employee[0]:', JSON.stringify(employees[0]));
        console.log('department[0]:', departments[0] ? JSON.stringify(departments[0]) : '(none)');
        console.log('leave[0]:', leaveBalances[0] ? JSON.stringify(leaveBalances[0]) : '(none — empty in payload)');
        console.log('attendance[0]:', JSON.stringify(attendanceLogs[0]));
        const dates = new Set(attendanceLogs.map((l) => l.attendance_date));
        console.log(`attendance distinct dates: ${dates.size}`);
        return;
    }

    if (!SUPABASE_URL || !SUPABASE_KEY) {
        console.error('ERROR: Missing SUPABASE_URL or SUPABASE_SERVICE_KEY in backend/.env');
        process.exit(1);
    }
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

    // Order matters: departments + employees first (FK targets)
    if (departments.length > 0) {
        await upsertBatches(supabase, 'departments', departments, 'department_id', 'departments');
    }
    await upsertBatches(supabase, 'employees', employees, 'emp_id', 'employees');
    if (leaveBalances.length > 0) {
        await upsertBatches(supabase, 'leave_balances', leaveBalances, 'emp_id', 'leave_balances');
    }
    await upsertBatches(supabase, 'attendance_logs', attendanceLogs, 'emp_id,attendance_date', 'attendance_logs');

    console.log('Ingestion complete.');
}

ingestFromJson().catch((err) => {
    console.error('Unhandled Fatal Error:', err);
    process.exit(1);
});
