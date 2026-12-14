"""
Attendance API Endpoints for AUTOCRAT ENGINEERS PostgreSQL Database:
  - employees(employee_id, employee_code, employee_name, department_id, designation, doj, email, contact_no, status)
  - departments(department_id, department_f_name, department_s_name)
  - designations(designation_id, designations_name, designation_code)
  - attendance_logs(attendance_log_id, attendance_date, employee_id, in_time, out_time, duration, status, status_code, punch_records)
  - holidays(holiday_id, holiday_name, holiday_date, record_status)
  - leave_balances(emp_id, pl_total, pl_remaining, cl_total, cl_remaining, sl_total, sl_remaining)
"""

from datetime import datetime, date, time
from decimal import Decimal
from flask import Blueprint, request, jsonify, send_file
import os
import re
import sys

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))
from backend.api.db import get_db_cursor

api_bp = Blueprint('attendance_api', __name__, url_prefix='/api')

try:
    from export_month_to_calculations import export_month_calculations
except Exception:
    export_month_calculations = None


def json_serial(obj):
    if isinstance(obj, (datetime, date)):
        return obj.isoformat()
    if isinstance(obj, time):
        return obj.strftime('%H:%M:%S')
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError(f"Type {type(obj)} not serializable")


EMP_SELECT = """
    SELECT 
        e.employee_id,
        COALESCE(e.employee_code::text, e.employee_id::text) as emp_code,
        e.employee_name,
        COALESCE(d.department_f_name, 'General') as department,
        COALESCE(des.designations_name, 'Staff') as designation,
        e.doj,
        COALESCE(e.email, '') as email,
        COALESCE(e.contact_no::text, '') as phone,
        COALESCE(e.status, 'Working') as status
    FROM employees e
    LEFT JOIN departments d ON e.department_id = d.department_id
    LEFT JOIN designations des ON e.designation = des.designation_id
"""


@api_bp.route('/health', methods=['GET'])
def health_check():
    try:
        with get_db_cursor() as cur:
            cur.execute("SELECT COUNT(*) FROM employees;")
            emp_cnt = cur.fetchone()[0]
            cur.execute("SELECT COUNT(*) FROM attendance_logs;")
            log_cnt = cur.fetchone()[0]
        return jsonify({
            "status": "online",
            "database": "AUTOCRAT ENGINEERS",
            "employees_count": emp_cnt,
            "attendance_logs_count": log_cnt
        })
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500


@api_bp.route('/months', methods=['GET'])
def list_months():
    try:
        with get_db_cursor() as cur:
            cur.execute("""
                SELECT
                    TO_CHAR(attendance_date, 'YYYY-MM') as month,
                    COUNT(*) as logs,
                    MIN(attendance_date) as start_date,
                    MAX(attendance_date) as end_date
                FROM attendance_logs
                GROUP BY month
                ORDER BY month;
            """)
            rows = cur.fetchall()
        months = []
        for r in rows:
            m_str, cnt, s_d, e_d = r
            d_obj = datetime.strptime(m_str, '%Y-%m')
            months.append({
                "month": m_str,
                "label": d_obj.strftime('%B %Y'),
                "logs_count": cnt,
                "start_date": s_d.strftime('%Y-%m-%d') if s_d else '',
                "end_date": e_d.strftime('%Y-%m-%d') if e_d else ''
            })
        return jsonify({"success": True, "months": months})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@api_bp.route('/attendance', methods=['GET'])
def get_month_attendance():
    month_query = request.args.get('month')
    try:
        with get_db_cursor() as cur:
            if not month_query:
                cur.execute("SELECT TO_CHAR(MAX(attendance_date), 'YYYY-MM') FROM attendance_logs;")
                res = cur.fetchone()
                month_query = res[0] if res and res[0] else '2026-08'

            cur.execute("""
                SELECT DISTINCT attendance_date
                FROM attendance_logs
                WHERE TO_CHAR(attendance_date, 'YYYY-MM') = %s
                ORDER BY attendance_date;
            """, (month_query,))
            date_rows = cur.fetchall()
            if not date_rows:
                return jsonify({"success": False, "error": f"No records found for month {month_query}"}), 404
            all_dates = [r[0].strftime('%Y-%m-%d') for r in date_rows]

            # 1. Fetch all employees
            cur.execute(EMP_SELECT + " ORDER BY e.employee_id;")
            all_emp_rows = cur.fetchall()
            all_employees_list = []
            emp_map = {}

            for r in all_emp_rows:
                eid, ecode, ename, dept, desig, doj, email, phone, estatus = r
                code_str = str(ecode) if ecode else str(eid)
                emp_obj = {
                    "id": code_str,
                    "emp_id": code_str,
                    "emp_code": code_str,
                    "db_id": eid,
                    "name": ename,
                    "emp_name": ename,
                    "department": dept,
                    "designation": desig,
                    "doj": doj.strftime('%Y-%m-%d') if doj else '',
                    "email": email or '',
                    "phone": phone or '',
                    "status": estatus,
                    "is_active": (estatus == 'Working')
                }
                all_employees_list.append(emp_obj)
                emp_map[eid] = emp_obj
                emp_map[code_str] = emp_obj

            # Filter employees for the active matrix
            status_filter = request.args.get('status', 'Working')
            if status_filter and status_filter.lower() != 'all':
                if status_filter.lower() in ('working', 'active', '1', 'true'):
                    employees = [emp for emp in all_employees_list if emp['status'] == 'Working']
                elif status_filter.lower() in ('resigned', '0', 'false'):
                    employees = [emp for emp in all_employees_list if emp['status'] == 'Resigned']
                else:
                    employees = all_employees_list
            else:
                employees = all_employees_list

            # 2. Fetch holidays
            try:
                cur.execute("""
                    SELECT holiday_date, holiday_name
                    FROM holidays
                    WHERE record_status = 1 AND TO_CHAR(holiday_date, 'YYYY-MM') = %s;
                """, (month_query,))
                holiday_rows = cur.fetchall()
                holiday_map = {r[0].strftime('%Y-%m-%d'): r[1] for r in holiday_rows}
            except Exception:
                holiday_map = {}
            if month_query == '2026-09':
                holiday_map.setdefault('2026-09-14', 'Varasiddhi Vinayaka Vrata')
            if month_query == '2026-10':
                holiday_map.setdefault('2026-10-17', 'Ayudha Pooja')
                holiday_map.pop('2026-10-21', None)

            # 3. Fetch attendance logs for target month
            cur.execute("""
                SELECT 
                    a.employee_id,
                    a.attendance_date,
                    COALESCE(a.detailed_status_code, a.status_code, a.status) as status_code,
                    a.in_time,
                    a.out_time,
                    COALESCE(a.total_duration, a.duration, 0) as duration_min,
                    COALESCE(a.punch_records, '') as punch_records,
                    a.leave_type,
                    a.is_on_leave,
                    a.remarks,
                    a.leave_status
                FROM attendance_logs a
                WHERE TO_CHAR(a.attendance_date, 'YYYY-MM') = %s
                ORDER BY a.attendance_date ASC, a.employee_id ASC;
            """, (month_query,))
            log_rows = cur.fetchall()

            max_log_date_str = max(r[1] for r in log_rows).strftime('%Y-%m-%d') if log_rows else None

            status_lookup = {}
            explicit_leave_usage = {}
            daily_list = []
            leave_details = []
            total_duration_minutes = 0

            def _tstr(t):
                if not t:
                    return ''
                s = t.strftime('%H:%M:%S')
                return '' if s == '00:00:00' else s

            for r in log_rows:
                eid, adate, raw_code, in_t, out_t, dur_min_raw, punch_rec, r_leave_type, r_is_on_leave, r_remarks, r_leave_status = r
                d_str = adate.strftime('%Y-%m-%d')
                emp_info = emp_map.get(eid) or emp_map.get(str(eid))
                emp_doj = emp_info.get('doj') if emp_info else None
                if emp_doj and d_str < emp_doj:
                    continue
                code_str = emp_info['emp_id'] if emp_info else str(eid)
                emp_name = emp_info['emp_name'] if emp_info else 'Unknown'
                dept = emp_info['department'] if emp_info else 'General'

                raw_code = str(raw_code).strip() if raw_code else 'A'
                clean_code = raw_code
                if d_str in holiday_map and clean_code in ['HO', 'Holiday', 'On Holiday', 'HOA', 'A', 'Absent', 'WO']:
                    clean_code = 'H'
                elif clean_code in ['Present', 'P']:
                    clean_code = 'P'
                elif clean_code in ['Absent', 'A', 'ALD']:
                    clean_code = 'A'
                elif clean_code in ['WOA']:
                    clean_code = 'WOA'
                elif clean_code in ['On WeeklyOff', 'WO']:
                    clean_code = 'WO'
                elif '3/4' in clean_code or '¾' in clean_code:
                    clean_code = '3/4P'
                elif clean_code.upper().startswith('P(1/4') or clean_code.startswith('P(¼'):
                    clean_code = '3/4P'
                elif '1/2' in clean_code or '½' in clean_code or clean_code == 'HD':
                    if clean_code.upper().startswith(('1/2CL', '1/2PL', '1/2SL', '½CL', '½PL', '½SL')):
                        clean_code = 'PL' if 'PL' in clean_code.upper() else ('CL' if 'CL' in clean_code.upper() else 'SL')
                    else:
                        clean_code = '1/2P'
                elif 'PL' in clean_code:
                    clean_code = 'PL'
                elif 'CL' in clean_code:
                    clean_code = 'CL'
                elif 'SL' in clean_code:
                    clean_code = 'SL'
                elif clean_code in ['HO', 'Holiday', 'On Holiday', 'HOA']:
                    clean_code = 'H'

                status_lookup[(code_str, d_str)] = clean_code
                status_lookup[(eid, d_str)] = clean_code

                # Accumulate explicit CSV/DB leaves per employee for monthly summary
                emp_exp = explicit_leave_usage.setdefault(code_str, {'PL': 0.0, 'CL': 0.0, 'SL': 0.0})
                raw_upper = raw_code.upper()
                l_val = float(r_leave_status) if r_leave_status is not None else 0.0
                if r_leave_type in ('PL', 'CL', 'SL') and l_val > 0:
                    emp_exp[r_leave_type] += l_val
                elif raw_upper in ('1/2CL1/2PL', '½CL½PL'):
                    emp_exp['CL'] += 0.5
                    emp_exp['PL'] += 0.5
                elif raw_upper in ('1/2SL1/2CL', '1/2CL1/2SL', '½SL½CL', '½CL½SL'):
                    emp_exp['SL'] += 0.5
                    emp_exp['CL'] += 0.5
                elif r_is_on_leave and l_val > 0:
                    for lt_opt in ('PL', 'CL', 'SL'):
                        if lt_opt in raw_upper:
                            emp_exp[lt_opt] += l_val
                            break

                in_str = _tstr(in_t)
                out_str = _tstr(out_t)
                dur_minutes = int(dur_min_raw or 0)
                total_duration_minutes += dur_minutes
                dur_str = f"{dur_minutes // 60:02d}:{dur_minutes % 60:02d}" if dur_minutes > 0 else ''
                work_hours = round(dur_minutes / 60.0, 2)

                # Parse all punches from punch_rec if available
                parsed_punches = []
                punch_details_list = []
                if punch_rec:
                    matches = re.findall(r'(\d{1,2}:\d{2}(?::\d{2})?)\s*(?:\(([a-zA-Z]+)\))?', str(punch_rec))
                    for m in matches:
                        p_time = m[0]
                        p_type = m[1].lower() if m[1] else ('out' if len(parsed_punches) % 2 == 1 else 'in')
                        parsed_punches.append(p_time)
                        punch_details_list.append({"time": p_time, "type": p_type})

                if not parsed_punches:
                    if in_str:
                        parsed_punches.append(in_str)
                        punch_details_list.append({"time": in_str, "type": "in"})
                    if out_str and out_str != in_str:
                        parsed_punches.append(out_str)
                        punch_details_list.append({"time": out_str, "type": "out"})
                elif out_str and out_str != in_str and out_str not in parsed_punches:
                    parsed_punches.append(out_str)
                    punch_details_list.append({"time": out_str, "type": "out"})

                first_punch_time = parsed_punches[0] if parsed_punches else in_str
                last_punch_time = out_str if (out_str and out_str != first_punch_time) else (parsed_punches[-1] if len(parsed_punches) > 1 else '')

                daily_list.append({
                    "date": d_str,
                    "emp_id": code_str,
                    "emp_name": emp_name,
                    "department": dept,
                    "status": clean_code,
                    "detailed_status_code": raw_code,
                    "status_desc": clean_code,
                    "leave_type": r_leave_type or '',
                    "is_on_leave": bool(r_is_on_leave),
                    "remarks": r_remarks or '',
                    "in_time": in_str or (first_punch_time or ''),
                    "out_time": out_str or (last_punch_time or ''),
                    "first_punch": first_punch_time or '',
                    "last_punch": last_punch_time or '',
                    "has_punch_out": bool(last_punch_time),
                    "punch_records": punch_rec or (f"{in_str}(in),{out_str}(out)," if in_str or out_str else ''),
                    "all_punches": parsed_punches,
                    "punch_details": punch_details_list,
                    "punch_count": len(parsed_punches),
                    "duration": dur_str,
                    "work_hours": work_hours
                })

                if clean_code in ['A', '1/2P', '3/4P', 'PL', 'CL', 'SL']:
                    is_sep17_18_no_punch = (d_str.endswith('-09-17') or d_str.endswith('-09-18')) and clean_code == 'A' and not in_str and not dur_str
                    if not is_sep17_18_no_punch:
                        leave_details.append({
                            'emp id': code_str,
                            'emplname': emp_name,
                            'department': dept,
                            'leave type': raw_code,
                            'leave value': '0.5 (Half Day)' if clean_code in ['1/2P', '3/4P'] else '1 (Full Day)',
                            'start date': d_str,
                            'end date': d_str,
                            'status': clean_code
                        })

            # 4. Fetch leave balances
            try:
                cur.execute("""
                    SELECT 
                        e.employee_id,
                        COALESCE(e.employee_code::text, e.employee_id::text) as emp_code,
                        COALESCE(lb.pl_total, 0),
                        COALESCE(lb.cl_total, 0),
                        COALESCE(lb.sl_total, 0),
                        COALESCE(lb.pl_remaining, 0),
                        COALESCE(lb.cl_remaining, 0),
                        COALESCE(lb.sl_remaining, 0)
                    FROM employees e
                    LEFT JOIN leave_balances lb ON lb.emp_id = e.employee_code::text;
                """)
                lb_rows = cur.fetchall()
            except Exception:
                lb_rows = []

            leave_map = {}
            leave_balances_list = []
            for r in lb_rows:
                eid, ecode, pl, cl, sl, pl_rem, cl_rem, sl_rem = r
                code_str = str(ecode) if ecode else str(eid)
                bal = {
                    "plTotal": float(pl or 0),
                    "clTotal": float(cl or 0),
                    "slTotal": float(sl or 0),
                    "rhoTotal": 0.0,
                    "coffTotal": 0.0,
                    "lopTotal": 0.0,
                    "pl_rem": float(pl_rem or 0),
                    "cl_rem": float(cl_rem or 0),
                    "sl_rem": float(sl_rem or 0)
                }
                leave_map[eid] = bal
                leave_map[code_str] = bal
                leave_balances_list.append({
                    "emp_id": code_str,
                    "db_id": eid,
                    "pl": bal["plTotal"],
                    "cl": bal["clTotal"],
                    "sl": bal["slTotal"],
                    "pl_total": bal["plTotal"],
                    "cl_total": bal["clTotal"],
                    "sl_total": bal["slTotal"],
                    "pl_bal": bal["plTotal"],
                    "cl_bal": bal["clTotal"],
                    "sl_bal": bal["slTotal"],
                    "pl_remaining": bal["pl_rem"],
                    "cl_remaining": bal["cl_rem"],
                    "sl_remaining": bal["sl_rem"]
                })

            # 5. Build matrix and summary
            matrix = []
            summary = []
            total_days = len(all_dates)

            for emp in employees:
                code_str = emp['emp_id']
                eid = emp['db_id']
                lb = leave_map.get(eid) or leave_map.get(code_str) or {
                    "plTotal": 0.0, "clTotal": 0.0, "slTotal": 0.0, "rhoTotal": 0.0, "coffTotal": 0.0, "lopTotal": 0.0
                }
                row = {
                    "emp_id": code_str,
                    "emp_name": emp['emp_name'],
                    "department": emp['department'],
                    "designation": emp['designation'],
                    "pl_bal": lb['plTotal'],
                    "cl_bal": lb['clTotal'],
                    "sl_bal": lb['slTotal']
                }
                p_cnt = a_cnt = wo_cnt = h_cnt = hd_cnt = 0
                emp_doj_str = emp.get('doj', '')

                for d in all_dates:
                    if emp_doj_str and d < emp_doj_str:
                        row[d] = ''
                        continue
                    is_sep17_18 = d.endswith('-09-17') or d.endswith('-09-18')
                    st = status_lookup.get((code_str, d)) or status_lookup.get((eid, d))
                    if is_sep17_18:
                        if st is None:
                            st = '-'
                        elif st in ['A', 'Absent']:
                            log_entry = next((l for l in daily_list if (l['emp_id'] == code_str or l['emp_id'] == str(eid)) and l['date'] == d), None)
                            if not log_entry or (not log_entry.get('in_time') and not log_entry.get('duration')):
                                st = '-'
                    elif st is None:
                        if max_log_date_str and d > max_log_date_str:
                            st = '-'
                        elif d in holiday_map:
                            st = 'H'
                        else:
                            st = 'WO' if datetime.strptime(d, '%Y-%m-%d').date().weekday() == 6 else 'A'
                    row[d] = st
                    if st in ['P', 'Present']:
                        p_cnt += 1
                    elif st in ['A', 'Absent', 'WOA']:
                        a_cnt += 1
                    elif st in ['WO', 'On WeeklyOff']:
                        wo_cnt += 1
                    elif st in ['H', 'HL', 'Holiday']:
                        h_cnt += 1
                    elif st in ['1/2P', 'HD', '3/4P', '½P', '¾P']:
                        hd_cnt += 1

                matrix.append(row)

                exp_leaves = explicit_leave_usage.get(code_str, {'PL': 0.0, 'CL': 0.0, 'SL': 0.0})
                exp_pl = exp_leaves['PL']
                exp_cl = exp_leaves['CL']
                exp_sl = exp_leaves['SL']

                unassigned = round(a_cnt * 1.0 + hd_cnt * 0.5, 2)
                rem = unassigned
                auto_pl = min(rem, max(0.0, lb['plTotal'] - exp_pl))
                rem = max(0.0, rem - auto_pl)
                auto_cl = min(rem, max(0.0, lb['clTotal'] - exp_cl))
                rem = max(0.0, rem - auto_cl)
                auto_sl = min(rem, max(0.0, lb['slTotal'] - exp_sl))
                rem = max(0.0, rem - auto_sl)

                pl_used = round(exp_pl + auto_pl, 2)
                cl_used = round(exp_cl + auto_cl, 2)
                sl_used = round(exp_sl + auto_sl, 2)
                lop_used = rem

                summary.append({
                    "emp_id": code_str,
                    "emp_name": emp['emp_name'],
                    "department": emp['department'],
                    "designation": emp['designation'],
                    "doj": emp.get('doj', ''),
                    "Total Days": total_days,
                    "Present (P)": p_cnt,
                    "present_days": p_cnt,
                    "Absent (A)": a_cnt,
                    "Half Day (HD)": hd_cnt,
                    "Holidays (H)": h_cnt,
                    "Week Off (WO)": wo_cnt,
                    "Attendance %": round((p_cnt / (total_days or 1)) * 100, 1),
                    "Payable Days": round(p_cnt + hd_cnt * 0.5, 1),
                    "total_pay_days": round(p_cnt + hd_cnt * 0.5 + pl_used + cl_used + sl_used, 1),
                    "PL Total": lb['plTotal'],
                    "CL Total": lb['clTotal'],
                    "SL Total": lb['slTotal'],
                    "pl_bal": lb['plTotal'],
                    "cl_bal": lb['clTotal'],
                    "sl_bal": lb['slTotal'],
                    "PL Used": round(pl_used, 2),
                    "CL Used": round(cl_used, 2),
                    "SL Used": round(sl_used, 2),
                    "pl_used": round(pl_used, 2),
                    "cl_used": round(cl_used, 2),
                    "sl_used": round(sl_used, 2),
                    "LWP Used": round(lop_used, 2),
                    "lop": round(lop_used, 2),
                    "PL Remaining": round(max(lb['plTotal'] - pl_used, 0), 2),
                    "CL Remaining": round(max(lb['clTotal'] - cl_used, 0), 2),
                    "SL Remaining": round(max(lb['slTotal'] - sl_used, 0), 2)
                })

            cur.execute("SELECT DISTINCT TO_CHAR(attendance_date, 'YYYY-MM') as m FROM attendance_logs ORDER BY m;")
            available_months = [row[0] for row in cur.fetchall()]

            meta = {
                "total_working_hours": round(total_duration_minutes / 60.0, 1),
                "leave_anomalies_count": len(leave_details),
                "present_healthy_count": len([s for s in summary if s.get("Present (P)", 0) > 0])
            }

        return jsonify({
            "success": True,
            "month": month_query,
            "total_employees": len(employees),
            "allDates": all_dates,
            "availableMonths": available_months,
            "employees": employees,
            "all_employees": all_employees_list,
            "matrix": matrix,
            "summary": summary,
            "daily": daily_list,
            "leaveDetails": leave_details,
            "leaveBalances": leave_balances_list,
            "meta": meta
        })
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 500


@api_bp.route('/leave-balances', methods=['GET'])
def get_leave_balances():
    try:
        with get_db_cursor() as cur:
            cur.execute("""
                SELECT 
                    e.employee_id,
                    COALESCE(e.employee_code::text, e.employee_id::text) as emp_code,
                    e.employee_name,
                    COALESCE(d.department_f_name, 'General') as department,
                    COALESCE(lb.pl_total, 0),
                    COALESCE(lb.cl_total, 0),
                    COALESCE(lb.sl_total, 0),
                    COALESCE(lb.pl_remaining, 0),
                    COALESCE(lb.cl_remaining, 0),
                    COALESCE(lb.sl_remaining, 0)
                FROM employees e
                LEFT JOIN departments d ON e.department_id = d.department_id
                LEFT JOIN leave_balances lb ON lb.emp_id = e.employee_code::text
                ORDER BY e.employee_name;
            """)
            rows = cur.fetchall()
            balances = []
            for r in rows:
                eid, ecode, ename, dept, pl, cl, sl, pl_rem, cl_rem, sl_rem = r
                code_str = str(ecode) if ecode else str(eid)
                balances.append({
                    "emp_id": code_str,
                    "db_id": eid,
                    "emp_name": ename,
                    "department": dept,
                    "pl": float(pl or 0),
                    "cl": float(cl or 0),
                    "sl": float(sl or 0),
                    "rho": 0.0,
                    "coff": 0.0,
                    "lop": 0.0,
                    "pl_bal": float(pl or 0),
                    "cl_bal": float(cl or 0),
                    "sl_bal": float(sl or 0),
                    "pl_remaining": float(pl_rem or 0),
                    "cl_remaining": float(cl_rem or 0),
                    "sl_remaining": float(sl_rem or 0)
                })
        return jsonify({"success": True, "total": len(balances), "leaveBalances": balances})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@api_bp.route('/employees', methods=['GET'])
def get_employees():
    status_filter = request.args.get('status')
    try:
        with get_db_cursor() as cur:
            query = EMP_SELECT
            params = []
            if status_filter and status_filter.lower() != 'all':
                if status_filter.lower() in ('working', 'active', '1', 'true'):
                    query += " WHERE e.status = 'Working'"
                elif status_filter.lower() in ('resigned', '0', 'false'):
                    query += " WHERE e.status = 'Resigned'"
                else:
                    query += " WHERE e.status = %s"
                    params.append(status_filter)
            query += " ORDER BY e.employee_id;"
            cur.execute(query, params)
            rows = cur.fetchall()

        emps = []
        for r in rows:
            eid, ecode, ename, dept, desig, doj, email, phone, estatus = r
            code_str = str(ecode) if ecode else str(eid)
            emps.append({
                "id": code_str,
                "db_id": eid,
                "name": ename,
                "emp_id": code_str,
                "emp_code": code_str,
                "emp_name": ename,
                "department": dept,
                "designation": desig,
                "doj": doj.strftime('%Y-%m-%d') if doj else '',
                "email": email or '',
                "phone": phone or '',
                "status": estatus or 'Working',
                "is_active": (estatus == 'Working')
            })

        return jsonify({"success": True, "count": len(emps), "employees": emps})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@api_bp.route('/export-calculations', methods=['GET'])
def download_calculations():
    month_query = request.args.get('month', '2026-08')
    try:
        import importlib, tempfile, uuid
        import export_month_to_calculations
        importlib.reload(export_month_to_calculations)
        formatted_month = month_query.replace('-', '_')
        temp_dir = tempfile.gettempdir()
        temp_path = os.path.join(temp_dir, f"Calculations_{formatted_month}_{uuid.uuid4().hex[:8]}.xlsx")
        output_file = export_month_to_calculations.export_month_calculations(month_query, output_path=temp_path)
        full_path = os.path.abspath(output_file)
        return send_file(
            full_path,
            as_attachment=True,
            download_name=f"Calculations_{formatted_month}.xlsx",
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@api_bp.route('/leave-application-preview', methods=['GET'])
def get_leave_preview():
    """
    Returns monthly leave status and dry-run preview (including old vs new balances per employee).
    """
    month_query = request.args.get('month', '2026-09')
    try:
        from backend.services.leave_application_service import get_leave_status_and_preview
        result = get_leave_status_and_preview(month_query)
        return jsonify(result)
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@api_bp.route('/apply-leaves', methods=['POST'])
def apply_leaves():
    """
    Applies leaves sequentially (CL -> PL -> SL) to unassigned absences and half-days.
    Updates attendance_logs and decrements leave_balances.
    """
    data = request.get_json(silent=True) or {}
    month_query = data.get('month') or request.args.get('month', '2026-09')
    order = tuple(data.get('order') or ['CL', 'PL', 'SL'])
    save = data.get('save', True)
    default_remarks = data.get('remarks', 'Auto Applied Leave')

    try:
        from backend.services.leave_application_service import apply_leaves_for_month
        result = apply_leaves_for_month(
            target_month=month_query,
            order=order,
            save=save,
            default_remarks=default_remarks
        )
        return jsonify(result)
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@api_bp.route('/reset-leaves', methods=['POST'])
def reset_leaves():
    """
    Reverts auto-applied leaves for the specified month and restores leave balances.
    """
    data = request.get_json(silent=True) or {}
    month_query = data.get('month') or request.args.get('month', '2026-09')
    default_remarks = data.get('remarks', 'Auto Applied Leave')

    try:
        from backend.services.leave_application_service import reset_leaves_for_month
        result = reset_leaves_for_month(
            target_month=month_query,
            default_remarks=default_remarks
        )
        return jsonify(result)
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@api_bp.route('/export-upload-template', methods=['GET'])
def download_upload_template():
    month_query = request.args.get('month', '2026-08')
    file_format = request.args.get('format', 'xlsx').lower()
    template_only = request.args.get('template_only', 'false').lower() in ('true', '1', 'yes')
    approved_by = request.args.get('approved_by', 'Smart')
    remarks = request.args.get('remarks', 'test')
    reason = request.args.get('reason', 'test')
    
    try:
        import importlib, tempfile, uuid
        import export_upload_template
        importlib.reload(export_upload_template)
        formatted_month = month_query.replace('-', '_')
        temp_dir = tempfile.gettempdir()
        
        if file_format == 'csv':
            temp_path = os.path.join(temp_dir, f"01_SMART_OFFICE_ENTRIES_{formatted_month}_{uuid.uuid4().hex[:8]}.csv")
            output_file = export_upload_template.generate_software_upload_csv(
                month_query,
                template_only=template_only,
                output_path=temp_path,
                approved_by=approved_by,
                default_remarks=remarks,
                default_reason=reason
            )
            download_name = f"01_SMART_OFFICE_ENTRIES_{formatted_month}.csv"
            mimetype = 'text/csv'
        else:
            temp_path = os.path.join(temp_dir, f"01_SMART_OFFICE_ENTRIES_{formatted_month}_{uuid.uuid4().hex[:8]}.xlsx")
            output_file = export_upload_template.generate_software_upload_template(
                month_query,
                template_only=template_only,
                output_path=temp_path,
                approved_by=approved_by,
                default_remarks=remarks,
                default_reason=reason
            )
            download_name = f"01_SMART_OFFICE_ENTRIES_{formatted_month}.xlsx"
            mimetype = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            
        full_path = os.path.abspath(output_file)
        return send_file(
            full_path,
            as_attachment=True,
            download_name=download_name,
            mimetype=mimetype
        )
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

