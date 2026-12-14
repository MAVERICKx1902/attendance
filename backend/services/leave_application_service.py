"""
Leave Application Service
Implements official Autocrat Engineering HR rules for monthly leave allotment:

1. CL (Casual Leave):
   - Max 3 days per employee per month.
   - Allotted first for unassigned absences.

2. PL (Privilege Leave):
   - If PL balance <= 10 days: Max 5 days can be granted for the month.
   - If PL balance > 10 days: Max half of PL balance (pl_balance / 2.0) can be granted.
   - Allotted after CL is exhausted (or if CL is 0).

3. SL (Sick Leave):
   - Strictly for sick leaves only (Max 3 days per month).
   - Only allotted if the record is explicitly flagged / marked as sick/medical.
   - Never automatically considered for general absences.

4. Combination Rules:
   - CL + PL: First CL (max 3 days), then remaining PL can be used up to PL cap.
   - If CL is 0, PL can be used, but never consider sick leaves.
   - SL + PL: Allot PL only; sick leaves only if applied/flagged (max 3 days only).
"""

from backend.api.db import get_db_cursor

LEAVE_TYPE_ID_MAP = {
    'CL': 3,
    'PL': 4,
    'SL': 5
}

def is_sick_leave_flagged(remarks):
    if not remarks:
        return False
    rem_lower = str(remarks).lower().strip()
    sick_keywords = ['sick', 'ill', 'fever', 'medical', 'hospital', 'health', 'doctor', 'surgery', 'injury', 'patient']
    return any(k in rem_lower for k in sick_keywords)

def apply_leaves_for_month(target_month, order=('CL', 'PL'), save=True, default_remarks='Auto Applied Leave'):
    """
    Applies leaves strictly adhering to Autocrat HR leave allotment rules.
    """
    with get_db_cursor() as cur:
        # 1. Fetch current available leave balances for each employee
        cur.execute("""
            SELECT e.employee_id, COALESCE(e.employee_code::text, e.employee_id::text) as emp_code,
                   COALESCE(lb.pl_remaining, 0) as pl,
                   COALESCE(lb.cl_remaining, 0) as cl,
                   COALESCE(lb.sl_remaining, 0) as sl
            FROM employees e
            JOIN leave_balances lb ON lb.emp_id = e.employee_code::text
            WHERE lb.pl_remaining > 0 OR lb.cl_remaining > 0 OR lb.sl_remaining > 0;
        """)
        balances = {}
        for r in cur.fetchall():
            eid, code, pl, cl, sl = r
            pl_bal = float(pl or 0)
            cl_bal = float(cl or 0)
            sl_bal = float(sl or 0)

            # Rule: PL Allotment Cap
            # Less than or equal to 10 days: Max 5 days can be granted.
            # More than 10 days: then half of PL balance can be given.
            if pl_bal <= 10.0:
                pl_allowed = min(pl_bal, 5.0)
            else:
                pl_allowed = min(pl_bal, pl_bal / 2.0)

            # Rule: CL Allotment Cap: Max 3 days per month
            cl_allowed = min(cl_bal, 3.0)

            # Rule: SL Allotment Cap: Max 3 days strictly for sick leave only
            sl_allowed = min(sl_bal, 3.0)

            balances[eid] = {
                'code': str(code),
                'CL_bal': cl_bal,
                'PL_bal': pl_bal,
                'SL_bal': sl_bal,
                'CL_allowed': cl_allowed,
                'PL_allowed': pl_allowed,
                'SL_allowed': sl_allowed,
                'cl_deduct': 0.0,
                'pl_deduct': 0.0,
                'sl_deduct': 0.0
            }

        # 2. Fetch unassigned absences & half-days in target month
        cur.execute("""
            SELECT al.attendance_log_id, al.employee_id, al.attendance_date, 
                   al.status_code, al.duration, al.remarks, al.late_by, al.early_by
            FROM attendance_logs al
            WHERE TO_CHAR(al.attendance_date, 'YYYY-MM') = %s
              AND (al.is_on_leave IS NOT TRUE AND al.leave_type IS NULL)
              AND (al.status_code IN ('A', 'WOA', '1/2P', 'HD', '3/4P', '¾P') OR al.status IN ('A', 'WOA'))
            ORDER BY al.attendance_date, al.employee_id;
        """, (target_month,))
        absences = cur.fetchall()

        applied_records = []
        counts_by_type = {'PL': 0, 'CL': 0, 'SL': 0}

        def _parse_mins(v):
            if v is None:
                return 0
            if isinstance(v, (int, float)):
                return float(v)
            s = str(v).strip()
            if ':' in s:
                try:
                    p = s.split(':')
                    return int(p[0]) * 60 + int(p[1])
                except (ValueError, IndexError):
                    return 0
            try:
                return float(s)
            except ValueError:
                return 0

        for row in absences:
            log_id, emp_id, att_date, st_code, dur, remarks, late_by, early_by = row
            if emp_id not in balances:
                continue

            emp_bal = balances[emp_id]

            # Determine value needed: 0.25 for 3/4P, 0.5 for half day, 1.0 for full absence
            is_quarter = (st_code in ('3/4P', '¾P'))
            is_half = (not is_quarter) and (st_code in ('1/2P', 'HD') or (dur and 0 < dur < 300))
            val_needed = 0.25 if is_quarter else (0.5 if is_half else 1.0)

            is_sick = is_sick_leave_flagged(remarks)
            allocated_type = None

            # Rule: If explicitly flagged as sick leave -> allow SL (max 3 days)
            if is_sick and emp_bal['SL_allowed'] >= val_needed:
                allocated_type = 'SL'
                emp_bal['SL_allowed'] -= val_needed
                emp_bal['sl_deduct'] += val_needed

            # Rule: Combination CL + PL
            # First CL (max 3 days can be granted), then remaining PL can be used
            elif emp_bal['CL_allowed'] >= val_needed:
                allocated_type = 'CL'
                emp_bal['CL_allowed'] -= val_needed
                emp_bal['cl_deduct'] += val_needed

            elif emp_bal['PL_allowed'] >= val_needed:
                allocated_type = 'PL'
                emp_bal['PL_allowed'] -= val_needed
                emp_bal['pl_deduct'] += val_needed

            if allocated_type:
                if val_needed >= 1.0:
                    session = 'All'
                elif _parse_mins(late_by) > _parse_mins(early_by):
                    session = 'Session 1'
                else:
                    session = 'Session 2'
                new_status_code = f"¾{allocated_type}" if is_quarter else (f"½{allocated_type}" if is_half else allocated_type)
                applied_records.append({
                    'log_id': log_id,
                    'emp_id': emp_id,
                    'emp_code': emp_bal['code'],
                    'date': att_date.strftime('%Y-%m-%d') if hasattr(att_date, 'strftime') else str(att_date),
                    'leave_type': allocated_type,
                    'leave_status': val_needed,
                    'session': session,
                    'new_status_code': new_status_code
                })
                counts_by_type[allocated_type] += 1

        # 3. If save=True, commit updates to database
        if save and applied_records:
            # Batch update attendance_logs
            for rec in applied_records:
                cur.execute("""
                    UPDATE attendance_logs
                    SET is_on_leave = true,
                        leave_type = %s,
                        leave_status = %s,
                        applicable_session = %s,
                        status_code = %s,
                        detailed_status_code = %s,
                        remarks = %s
                    WHERE attendance_log_id = %s;
                """, (
                    rec['leave_type'],
                    rec['leave_status'],
                    rec['session'],
                    rec['new_status_code'],
                    rec['new_status_code'],
                    default_remarks,
                    rec['log_id']
                ))

            # Update employee_leave_balance table for affected employees
            for eid, bal in balances.items():
                for lt in ('PL', 'CL', 'SL'):
                    deduct = bal[f"{lt.lower()}_deduct"]
                    if deduct > 0:
                        cur.execute("""
                            UPDATE employee_leave_balance
                            SET leave_balance = GREATEST(0, leave_balance - %s)
                            WHERE employee_id = %s AND leave_type_id = %s;
                        """, (deduct, eid, LEAVE_TYPE_ID_MAP[lt]))

        employees_affected = len(set(r['emp_id'] for r in applied_records))
        balances_summary = {}
        for eid, b in balances.items():
            code = str(b['code'])
            new_pl = round(b['PL_bal'] - b['pl_deduct'], 2)
            new_cl = round(b['CL_bal'] - b['cl_deduct'], 2)
            new_sl = round(b['SL_bal'] - b['sl_deduct'], 2)
            balances_summary[code] = {
                'employee_id': eid,
                'emp_code': code,
                'old_pl': b['PL_bal'],
                'old_cl': b['CL_bal'],
                'old_sl': b['SL_bal'],
                'new_pl': new_pl,
                'new_cl': new_cl,
                'new_sl': new_sl,
                'pl_deduct': b['pl_deduct'],
                'cl_deduct': b['cl_deduct'],
                'sl_deduct': b['sl_deduct'],
                'has_change': (b['pl_deduct'] > 0 or b['cl_deduct'] > 0 or b['sl_deduct'] > 0)
            }

        return {
            "success": True,
            "month": target_month,
            "applied_count": len(applied_records),
            "employees_affected": employees_affected,
            "pl_count": counts_by_type['PL'],
            "cl_count": counts_by_type['CL'],
            "sl_count": counts_by_type['SL'],
            "records": applied_records,
            "balances": balances_summary
        }


def reset_leaves_for_month(target_month, default_remarks='Auto Applied Leave'):
    """
    Reverts auto-applied leaves for the month, restores employee_leave_balance, and resets attendance_logs.
    """
    with get_db_cursor() as cur:
        # Find auto applied records
        cur.execute("""
            SELECT al.attendance_log_id, al.employee_id,
                   al.leave_type, al.leave_status, al.duration
            FROM attendance_logs al
            WHERE TO_CHAR(al.attendance_date, 'YYYY-MM') = %s
              AND al.remarks = %s;
        """, (target_month, default_remarks))
        records = cur.fetchall()

        if not records:
            return {"success": True, "reverted_count": 0, "message": "No auto-applied leaves found for this month."}

        # Aggregate refunds by employee_id and leave_type
        refunds = {} # (employee_id, leave_type_id): amount
        for r in records:
            _, emp_id, l_type, l_status, _ = r
            val = float(l_status or 1.0)
            lt_id = LEAVE_TYPE_ID_MAP.get(l_type)
            if lt_id:
                key = (emp_id, lt_id)
                refunds[key] = refunds.get(key, 0.0) + val

        # Reset attendance logs
        cur.execute("""
            UPDATE attendance_logs
            SET is_on_leave = false,
                leave_type = NULL,
                leave_status = NULL,
                applicable_session = NULL,
                status_code = CASE WHEN duration > 0 AND duration < 300 THEN '1/2P' ELSE 'A' END,
                detailed_status_code = CASE WHEN duration > 0 AND duration < 300 THEN '1/2P' ELSE 'A' END,
                remarks = NULL
            WHERE TO_CHAR(attendance_date, 'YYYY-MM') = %s
              AND remarks = %s;
        """, (target_month, default_remarks))

        # Restore employee_leave_balance
        for (emp_id, lt_id), refund_amt in refunds.items():
            cur.execute("""
                UPDATE employee_leave_balance
                SET leave_balance = leave_balance + %s
                WHERE employee_id = %s AND leave_type_id = %s;
            """, (refund_amt, emp_id, lt_id))

        return {
            "success": True,
            "month": target_month,
            "reverted_count": len(records),
            "employees_affected": len(set(k[0] for k in refunds.keys()))
        }


def get_leave_status_and_preview(target_month):
    """
    Checks if leaves have already been applied for target_month.
    If applied, returns applied summary and current/prior balances.
    If not applied, computes a dry-run preview with old vs new balances.
    """
    with get_db_cursor() as cur:
        cur.execute("""
            SELECT al.attendance_log_id, al.employee_id, COALESCE(e.employee_code::text, al.employee_id::text) as emp_code,
                   al.leave_type, al.leave_status, al.attendance_date, al.status_code
            FROM attendance_logs al
            JOIN employees e ON e.employee_id = al.employee_id
            WHERE TO_CHAR(al.attendance_date, 'YYYY-MM') = %s
              AND al.remarks = 'Auto Applied Leave';
        """, (target_month,))
        applied_rows = cur.fetchall()

    if applied_rows:
        # Leaves already applied in DB
        applied_by_emp = {}
        applied_records = []
        counts = {'PL': 0, 'CL': 0, 'SL': 0}
        for r in applied_rows:
            log_id, emp_id, emp_code, l_type, l_status, att_date, st_code = r
            val = float(l_status or 1.0)
            l_type_clean = l_type or 'PL'
            counts[l_type_clean] = counts.get(l_type_clean, 0) + 1
            if emp_code not in applied_by_emp:
                applied_by_emp[emp_code] = {'PL': 0.0, 'CL': 0.0, 'SL': 0.0, 'emp_id': emp_id}
            applied_by_emp[emp_code][l_type_clean] += val
            applied_records.append({
                'log_id': log_id,
                'emp_id': emp_id,
                'emp_code': str(emp_code),
                'date': att_date.strftime('%Y-%m-%d') if hasattr(att_date, 'strftime') else str(att_date),
                'leave_type': l_type_clean,
                'leave_status': val,
                'new_status_code': st_code or l_type_clean
            })

        # Fetch current DB balance (which is already the new balance)
        with get_db_cursor() as cur:
            cur.execute("""
                SELECT lb.emp_id, COALESCE(lb.pl_remaining, 0), COALESCE(lb.cl_remaining, 0), COALESCE(lb.sl_remaining, 0)
                FROM leave_balances lb;
            """)
            db_bals = {str(r[0]): {'pl': float(r[1]), 'cl': float(r[2]), 'sl': float(r[3])} for r in cur.fetchall()}

        balances_summary = {}
        all_codes = set(db_bals.keys()) | set(applied_by_emp.keys())
        for code in all_codes:
            curr = db_bals.get(code, {'pl': 0.0, 'cl': 0.0, 'sl': 0.0})
            ded = applied_by_emp.get(code, {'PL': 0.0, 'CL': 0.0, 'SL': 0.0})
            old_pl = round(curr['pl'] + ded['PL'], 2)
            old_cl = round(curr['cl'] + ded['CL'], 2)
            old_sl = round(curr['sl'] + ded['SL'], 2)
            new_pl = round(curr['pl'], 2)
            new_cl = round(curr['cl'], 2)
            new_sl = round(curr['sl'], 2)
            has_change = (ded['PL'] > 0 or ded['CL'] > 0 or ded['SL'] > 0)
            balances_summary[code] = {
                'emp_code': code,
                'old_pl': old_pl,
                'old_cl': old_cl,
                'old_sl': old_sl,
                'new_pl': new_pl,
                'new_cl': new_cl,
                'new_sl': new_sl,
                'pl_deduct': ded['PL'],
                'cl_deduct': ded['CL'],
                'sl_deduct': ded['SL'],
                'has_change': has_change
            }

        return {
            "success": True,
            "month": target_month,
            "is_already_applied": True,
            "applied_count": len(applied_rows),
            "employees_affected": len(applied_by_emp),
            "pl_count": counts['PL'],
            "cl_count": counts['CL'],
            "sl_count": counts['SL'],
            "records": applied_records,
            "balances": balances_summary
        }
    else:
        # Not yet applied: run dry-run simulation
        sim = apply_leaves_for_month(target_month, save=False)
        sim['is_already_applied'] = False
        return sim
