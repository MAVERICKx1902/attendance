"""
Autocrat Solutions - Attendance Processor Core
Enterprise Edition

This module converts raw biometric / manual attendance Excel dumps into
formatted, HR-ready monthly attendance sheets.

Input: Raw Excel (.xlsx/.xls) with at least:
 - Employee ID / Code
 - Employee Name (optional)
 - Date
 - Time / Punch Time / DateTime
 - Optional: Department, Shift, Device

Output: Formatted Excel with 5 sheets:
 1. Cleaned Logs
 2. Daily Matrix (P/A/L/H/HD + Late + Hours)
 3. Monthly Summary (Includes PL/CL/SL/LOP sequential deductions & Total Pay Days)
 4. Config & Holidays
"""

import re
from datetime import datetime, timedelta, time
from typing import Dict, List, Tuple, Optional, Any
import pandas as pd
import numpy as np

COLUMN_ALIASES = {
    'emp_id': ['emp id', 'employee id', 'employee code', 'emp code', 'id', 'code', 'staff id', 'card no', 'enroll', 'user id', 'employee_code'],
    'emp_name': ['emp name', 'employee name', 'name', 'staff name', 'employee', 'person', 'emplname', 'employee_name'],
    'datetime': ['datetime', 'date time', 'punch datetime', 'timestamp', 'log time'],
    'date': ['date', 'punch date', 'attendance date', 'day', 'work date', 'log date'],
    'time': ['time', 'punch time', 'log time', 'in time', 'out time', 'check time'],
    'department': ['department', 'dept', 'division', 'team', 'sec', 'section'],
    'status': ['status', 'att status', 'status code', 'complinfreestatus', 'compinfreestatus', 'free status', 'in/out', 'io', 'type', 'punch', 'direction'],
    'doj': ['doj', 'date of joining', 'joining date', 'start date'],
    'duration': ['durationhhmm', 'duration hhmm', 'duration_hhmm', 'durationhh:mm', 'duration (hh:mm)', 'duration', 'totalduration', 'work duration', 'worked hours', 'hours']
}

def normalize_col(col: str) -> str:
    return re.sub(r'[^a-z0-9 ]', '', str(col).lower().strip())

def parse_duration_value(val: Any) -> float:
    if pd.isna(val) or val is None or val == '':
        return 0.0
    if isinstance(val, (int, float)):
        if 0 < val <= 1.0:
            return float(val) * 24.0
        if val > 24:
            s = str(int(val))
            if len(s) in (3, 4):
                h = int(s[:-2])
                m = int(s[-2:])
                if 0 <= m < 60:
                    return h + m / 60.0
            return float(val) / 60.0
        return float(val)

    val_str = str(val).strip().lower()
    if not val_str or val_str in ['0', '00:00', '00:00:00']:
        return 0.0

    # Format HH:MM or HH:MM:SS (e.g. "08:30" or "08:30:00")
    tm = re.match(r'^(\d{1,2}):(\d{2})(?::(\d{2}))?$', val_str)
    if tm:
        h = int(tm.group(1))
        m = int(tm.group(2))
        return h + m / 60.0

    # Format HHMM (e.g. "0830", "830")
    hhmm = re.match(r'^(\d{1,2})(\d{2})$', val_str)
    if hhmm:
        h = int(hhmm.group(1))
        m = int(hhmm.group(2))
        if 0 <= m < 60:
            return h + m / 60.0

    # Format "8h 30m", "8hrs 30min"
    hm = re.match(r'^(\d+)\s*(?:h|hr|hrs|hour|hours)\s*(?:(\d+)\s*(?:m|min|mins|minute|minutes)?)?$', val_str)
    if hm:
        h = int(hm.group(1))
        m = int(hm.group(2) or 0)
        return h + m / 60.0

    min_match = re.match(r'^(\d+(?:\.\d+)?)\s*(?:min|mins|m|minutes)$', val_str)
    if min_match:
        num = float(min_match.group(1))
        if num > 24:
            return num / 60.0
        return num

    try:
        num = float(val_str)
        if 0 < num <= 1.0:
            return num * 24.0
        if num > 24:
            return num / 60.0
        return num
    except:
        return 0.0

def parse_leave_summary_df(input_path: str) -> Dict[str, Dict[str, Any]]:
    balances = {}
    try:
        try:
            xls = pd.ExcelFile(input_path, engine='openpyxl')
        except Exception:
            xls = pd.ExcelFile(input_path)
        leave_sheet = None
        for s in xls.sheet_names:
            s_clean = re.sub(r'[^a-z]', '', str(s).lower())
            if 'leave' in s_clean or 'balance' in s_clean:
                if 'rule' not in s_clean and 'format' not in s_clean:
                    leave_sheet = s
                    break

        if leave_sheet:
            df_ls = pd.read_excel(xls, sheet_name=leave_sheet)
            cols = {re.sub(r'[^a-z0-9]', '', str(c).lower()): c for c in df_ls.columns}

            code_col = cols.get('employeecode') or cols.get('employeeid') or cols.get('empid') or next((cols[k] for k in cols if 'code' in k or 'id' in k), None)
            name_col = cols.get('employeename') or next((cols[k] for k in cols if 'name' in k), None)
            pl_col = cols.get('plbalance') or cols.get('pl') or next((cols[k] for k in cols if 'pl' in k), None)
            cl_col = cols.get('clbalance') or cols.get('cl') or next((cols[k] for k in cols if 'cl' in k), None)
            sl_col = cols.get('slbalance') or cols.get('sl') or next((cols[k] for k in cols if 'sl' in k), None)
            lop_col = cols.get('lopbalance') or cols.get('lop') or cols.get('lwpbalance') or next((cols[k] for k in cols if 'lop' in k or 'lwp' in k), None)

            def safe_float(val, default=0.0):
                try:
                    return float(val) if pd.notna(val) else default
                except:
                    return default

            if code_col:
                for _, row in df_ls.iterrows():
                    code_val = str(row[code_col]).strip() if pd.notna(row[code_col]) else ''
                    if not code_val or code_val.lower() == 'nan': continue
                    code_clean = re.sub(r'[^a-z0-9]', '', code_val.lower())

                    balances[code_clean] = {
                        'emp_name': str(row[name_col]).strip() if name_col and pd.notna(row[name_col]) else '',
                        'pl': safe_float(row[pl_col], 12.0) if pl_col else 12.0,
                        'cl': safe_float(row[cl_col], 6.0) if cl_col else 6.0,
                        'sl': safe_float(row[sl_col], 6.0) if sl_col else 6.0,
                        'lop': safe_float(row[lop_col], 0.0) if lop_col else 0.0,
                    }
    except Exception as e:
        print(f"[Leave Summary Notice] {e}")
    return balances

def detect_columns(df: pd.DataFrame) -> Dict[str, str]:
    norm_map = {normalize_col(c): c for c in df.columns}
    detected = {}
    for logical, aliases in COLUMN_ALIASES.items():
        for alias in aliases:
            alias_norm = normalize_col(alias)
            for ncol, orig in norm_map.items():
                if alias_norm == ncol or alias_norm in ncol or ncol in alias_norm:
                    if logical not in detected:
                        detected[logical] = orig
                        break
            if logical in detected:
                break
    return detected

def clean_dataframe(df: pd. DataFrame) -> Tuple[pd.DataFrame, Dict]:
    df = df.copy()
    df.columns = [str(c).strip() for c in df.columns]
    detected = detect_columns(df)
    
    emp_id_col = detected.get('emp_id')
    emp_name_col = detected.get('emp_name')
    datetime_col = detected.get('datetime')
    date_col = detected.get('date')
    time_col = detected.get('time')
    dept_col = detected.get('department')
    doj_col = detected.get('doj')
    duration_col = detected.get('duration')

    work = pd.DataFrame()
    if emp_id_col:
        work['emp_id'] = df[emp_id_col].astype(str).str.strip()
    else:
        work['emp_id'] = df.iloc[:,0].astype(str)

    if emp_name_col:
        work['emp_name'] = df[emp_name_col].astype(str).str.strip()
    else:
        work['emp_name'] = work['emp_id']

    if dept_col:
        work['department'] = df[dept_col].astype(str)
    else:
        work['department'] = 'General'

    if doj_col:
        work['doj'] = pd.to_datetime(df[doj_col], errors='coerce', dayfirst=True).dt.date
    else:
        work['doj'] = None

    if duration_col:
        work['duration_hours'] = df[duration_col].apply(parse_duration_value)
    else:
        work['duration_hours'] = None

    # Parse datetime
    if datetime_col and datetime_col in df.columns:
        work['punch_datetime'] = pd.to_datetime(df[datetime_col], errors='coerce', dayfirst=True)
    elif date_col and date_col in df.columns:
        dates = pd.to_datetime(df[date_col], errors='coerce', dayfirst=True)
        if time_col and time_col in df.columns:
            times = pd.to_datetime(df[time_col], errors='coerce').dt.time 
            combined = []
            for d, t in zip(dates, times):
                if pd.isna(d):
                    combined.append(pd.NaT)
                elif pd.isna(t):
                    combined.append(d)
                else:
                    try:
                        combined.append(datetime.combine(d.date(), t))
                    except:
                        combined.append(d)
            work['punch_datetime'] = pd.Series(combined)
        else:
            work['punch_datetime'] = dates
    else:
        work['punch_datetime'] = pd.NaT

    work = work.dropna(subset=['punch_datetime'])
    work['punch_datetime'] = pd.to_datetime(work['punch_datetime'])
    work['date'] = work['punch_datetime'].dt.date
    work['time'] = work['punch_datetime'].dt.time
    work['date_str'] = work['punch_datetime'].dt.strftime('%Y-%m-%d')

    work = work[work['emp_id'].str.lower() != 'nan']
    work = work[work['emp_id'].str.strip() != '']
    work = work.sort_values(['emp_id', 'punch_datetime'])

    meta = {
        'detected_columns': detected,
        'total_rows': len(work),
        'employees': work['emp_id'].nunique(),
        'date_range': [str(work['date'].min()), str(work['date'].max())] if len(work)>0 else []
    }
    return work, meta

def process_attendance(
    input_path: str = None,
    df: pd.DataFrame = None,
    company_name: str = "Autocrat Solutions",
    month: Optional[str] = None,
    working_hours_threshold: float = 4.5,
    full_day_hours: float = 8.5,
    late_threshold: str = "10:00",
    holidays: List[str] = None,
    weekoff: List[int] = None,
    output_path: str = None,
):
    if holidays is None:
        holidays = []
    if weekoff is None:
        weekoff = [6] # Sunday

    log_df = None
    emp_df = None

    if df is None:
        if input_path is None:
            raise ValueError("Provide input_path or df")
        try:
            xls = pd.ExcelFile(input_path, engine='openpyxl')
        except Exception:
            xls = pd.ExcelFile(input_path)

        for s in xls.sheet_names:
            s_clean = re.sub(r'[^a-z]', '', str(s).lower())
            if s_clean in ['attendancelogs', 'attendanceexportlogs', 'dailylogs', 'logs']:
                try:
                    log_df = pd.read_excel(xls, sheet_name=s)
                    break
                except:
                    pass

        if log_df is None or log_df.empty:
            for s in xls.sheet_names:
                s_clean = re.sub(r'[^a-z]', '', str(s).lower())
                if ('attendance' in s_clean or 'log' in s_clean) and 'leave' not in s_clean and 'rule' not in s_clean:
                    try:
                        temp = pd.read_excel(xls, sheet_name=s)
                        if len(temp) > 0:
                            log_df = temp
                            break
                    except:
                        pass

        for s in xls.sheet_names:
            s_clean = re.sub(r'[^a-z]', '', str(s).lower())
            if s_clean in ['employees', 'employee', 'employeedirectory', 'staff']:
                try:
                    emp_df = pd.read_excel(xls, sheet_name=s)
                    break
                except:
                    pass

        if log_df is not None and emp_df is not None and not log_df.empty and not emp_df.empty:
            cols_l = {re.sub(r'[^a-z0-9]', '', str(c).lower()): c for c in log_df.columns}
            cols_e = {re.sub(r'[^a-z0-9]', '', str(c).lower()): c for c in emp_df.columns}

            if 'employeeid' in cols_l and 'employeecode' not in cols_l and 'employeename' not in cols_l:
                emp_id_l = cols_l['employeeid']
                emp_id_e = cols_e.get('employeeid')
                if emp_id_e:
                    dept_df = None
                    for s in xls.sheet_names:
                        if re.sub(r'[^a-z]', '', str(s).lower()) in ['departments', 'department']:
                            try:
                                dept_df = pd.read_excel(xls, sheet_name=s)
                                break
                            except:
                                pass

                    e_sub = emp_df.copy()
                    if dept_df is not None and not dept_df.empty:
                        cols_d = {re.sub(r'[^a-z0-9]', '', str(c).lower()): c for c in dept_df.columns}
                        if 'departmentid' in cols_d and 'departmentid' in cols_e:
                            d_name_col = cols_d.get('departmentfname') or cols_d.get('departmentsname') or cols_d.get('departmentname')
                            if d_name_col:
                                dept_map = dict(zip(dept_df[cols_d['departmentid']].astype(str), dept_df[d_name_col].astype(str)))
                                d_id_e = cols_e['departmentid']
                                e_sub['Department'] = e_sub[d_id_e].astype(str).map(dept_map).fillna('General')

                    log_df = log_df.merge(e_sub, left_on=emp_id_l, right_on=emp_id_e, how='left')

        raw = log_df if log_df is not None else pd.read_excel(xls, sheet_name=0)
    else:
        raw = df

    cleaned, meta = clean_dataframe(raw)
    if cleaned.empty:
        raise ValueError("No valid attendance records found after cleaning")

    # Build DOJ and Status maps
    emp_doj_map = {}
    emp_status_map = {}
    if emp_df is not None and not emp_df.empty:
        cols_e = {re.sub(r'[^a-z0-9]', '', str(c).lower()): c for c in emp_df.columns}
        id_c = cols_e.get('employeecode') or cols_e.get('employeeid') or cols_e.get('empid')
        doj_c = cols_e.get('doj') or cols_e.get('dateofjoining') or cols_e.get('joiningdate')
        status_c = cols_e.get('status')
        if id_c:
            for _, r in emp_df.iterrows():
                if pd.notna(r[id_c]):
                    try:
                        clean_id = re.sub(r'[^a-z0-9]', '', str(r[id_c]).lower())
                        if doj_c and pd.notna(r[doj_c]):
                            parsed_doj = pd.to_datetime(r[doj_c], errors='coerce', dayfirst=True).date()
                            if pd.notna(parsed_doj):
                                emp_doj_map[clean_id] = parsed_doj
                        if status_c and pd.notna(r[status_c]):
                            st_val = str(r[status_c]).strip()
                            emp_status_map[clean_id] = 'Resigned' if st_val in ['Resigned', '0'] else 'Working'
                    except:
                        pass

    leave_balances = parse_leave_summary_df(input_path) if input_path else {}
    meta['leaveBalances'] = leave_balances

    try:
        late_time = datetime.strptime(late_threshold, "%H:%M").time()
    except:
        late_time = time(10, 0)

    holiday_dates = set()
    for h in holidays:
        try:
            d = pd.to_datetime(h, dayfirst=True).date()
            holiday_dates.add(d)
        except:
            continue

    if month:
        try:
            month_dt = pd.to_datetime(month)
            cleaned = cleaned[cleaned['punch_datetime'].dt.to_period('M') == month_dt.to_period('M')]
        except:
            pass

    daily_records = []
    grouped = cleaned.groupby(['emp_id', 'date'])

    for (emp_id, date), group in grouped:
        group = group.sort_values('punch_datetime')
        first_punch = group['punch_datetime'].iloc[0]
        last_punch = group['punch_datetime'].iloc[-1]
        emp_name = group['emp_name'].iloc[0]
        dept = group['department'].iloc[0] if 'department' in group else 'General'

        # Check pre-computed duration
        override_hours = group['duration_hours'].dropna()
        if len(override_hours) > 0 and override_hours.iloc[0] > 0:
            hours = float(override_hours.iloc[0])
        elif len(group) == 1:
            hours = 0.0
        else:
            delta = (last_punch - first_punch).total_seconds() / 3600.0
            hours = min(delta, 24.0)

        is_holiday = date in holiday_dates
        is_weekoff = date.weekday() in weekoff

        if is_holiday:
            status = 'H'
        elif is_weekoff:
            status = 'WO'
        else:
            if hours >= full_day_hours:
                status = 'P'
            elif hours >= 6.0:
                status = '3/4P'
            elif hours >= working_hours_threshold:
                status = '1/2P'
            elif hours > 0:
                status = 'A'
            else:
                status = 'P' if len(group) >= 1 else 'A'

        is_late = first_punch.time() > late_time and status not in ('H', 'WO')

        daily_records.append({
            'emp_id': emp_id,
            'emp_name': emp_name,
            'department': dept,
            'date': date,
            'day': date.strftime('%a'),
            'first_punch': first_punch.time().strftime('%H:%M:%S'),
            'last_punch': last_punch.time().strftime('%H:%M:%S'),
            'punch_count': len(group),
            'hours': round(hours, 2),
            'status': status,
            'late': 'Yes' if is_late else 'No',
            'is_holiday': is_holiday,
            'is_weekoff': is_weekoff,
        })

    daily_df = pd.DataFrame(daily_records)
    if daily_df.empty:
        raise ValueError("No daily records aggregated")

    unique_dates = sorted(daily_df['date'].unique())
    min_d = min(unique_dates)
    max_d = max(unique_dates)

    if min_d.year == 2026 and min_d.month == 1:
        start_d = datetime(2026, 1, 1).date()
    else:
        start_d = min_d

    all_dates = [start_d + timedelta(days=i) for i in range((max_d - start_d).days + 1)]

    employees = daily_df[['emp_id', 'emp_name', 'department']].drop_duplicates()

    matrix_rows = []
    summary_rows = []
    for _, emp in employees.iterrows():
        emp_id = emp['emp_id']
        emp_clean = re.sub(r'[^a-z0-9]', '', str(emp_id).lower())
        emp_doj = emp_doj_map.get(emp_clean)
        emp_daily = daily_df[daily_df['emp_id'] == emp_id].set_index('date')

        row = {'emp_id': emp_id, 'emp_name': emp['emp_name'], 'department': emp['department']}
        present = 0.0
        absent = 0.0
        half = 0.0
        three_quarter = 0.0
        holiday = 0
        weekoff_c = 0
        late = 0
        total_hours = 0.0

        emp_max_date = emp_daily.index.max() if not emp_daily.empty else None

        for d in all_dates:
            if emp_doj and d < emp_doj:
                row[d.strftime('%Y-%m-%d')] = '-'
                continue

            if d in emp_daily.index:
                rec = emp_daily.loc[d]
                if isinstance(rec, pd.DataFrame):
                    rec = rec.iloc[0]
                status = rec['status']
                row[d.strftime('%Y-%m-%d')] = status
                if status == 'P': present += 1.0
                elif status == '3/4P': three_quarter += 1.0; present += 0.75
                elif status == '1/2P' or status == 'HD': half += 1.0; present += 0.5
                elif status == 'A' or status == 'WOA': absent += 1.0
                elif status == 'H': holiday += 1
                elif status == 'WO': weekoff_c += 1
                if rec['late'] == 'Yes': late += 1
                total_hours += rec['hours']
            else:
                if emp_max_date and d > emp_max_date:
                    row[d.strftime('%Y-%m-%d')] = '-'
                elif d in holiday_dates:
                    row[d.strftime('%Y-%m-%d')] = 'H'
                    holiday += 1
                elif d.weekday() in weekoff:
                    row[d.strftime('%Y-%m-%d')] = 'WO'
                    weekoff_c += 1
                else:
                    row[d.strftime('%Y-%m-%d')] = 'A'
                    absent += 1.0

        matrix_rows.append(row)

        emp_bal_info = leave_balances.get(emp_clean, {})
        pl_bal = emp_bal_info.get('pl', 12.0)
        cl_bal = emp_bal_info.get('cl', 6.0)
        sl_bal = emp_bal_info.get('sl', 6.0)

        unassigned_absences = (absent * 1.0) + (half * 0.5) + (three_quarter * 0.25)

        pl_used = min(unassigned_absences, pl_bal)
        rem_1 = unassigned_absences - pl_used

        cl_used = min(rem_1, cl_bal)
        rem_2 = rem_1 - cl_used

        sl_used = min(rem_2, sl_bal)
        lop_used = rem_2 - sl_used

        total_pay_days = present + pl_used + cl_used + sl_used

        summary_rows.append({
            'emp_id': emp_id,
            'emp_name': emp['emp_name'],
            'department': emp['department'],
            'status': emp_status_map.get(emp_clean, 'Working'),
            'doj': emp_doj.strftime('%Y-%m-%d') if emp_doj else '-',
            'Total Days': len(all_dates),
            'Present (P)': round(present, 2),
            'Absent (A)': round(absent, 2),
            'Half Day (HD)': round(half, 2),
            'PL Used': round(pl_used, 2),
            'CL Used': round(cl_used, 2),
            'SL Used': round(sl_used, 2),
            'LOP': round(lop_used, 2),
            'Total Pay Days': round(total_pay_days, 2),
            'PL Remaining': round(max(pl_bal - pl_used, 0.0), 2),
            'CL Remaining': round(max(cl_bal - cl_used, 0.0), 2),
            'SL Remaining': round(max(sl_bal - sl_used, 0.0), 2),
            'Holidays (H)': holiday,
            'Week Off (WO)': weekoff_c,
            'Late Marks': late,
            'Total Hours': round(total_hours, 2),
            'Avg Hours/Day': round(total_hours / max(present, 1.0), 2),
            'Attendance %': round((present) / max(len(all_dates) - holiday - weekoff_c, 1) * 100, 2)
        })

    matrix_df = pd.DataFrame(matrix_rows)
    summary_df = pd.DataFrame(summary_rows)

    cleaned_export = cleaned.copy()
    cleaned_export['punch_datetime'] = cleaned_export['punch_datetime'].astype(str)

    config_data = {
        'Parameter': ['Company Name', 'Month', 'Working Hours Threshold', 'Full Day Hours', 'Late Threshold', 'WeekOff (0=Mon)', 'Holidays', 'Generated On', 'Total Employees', 'Date Range'],
        'Value': [company_name, month or 'Auto', working_hours_threshold, full_day_hours, late_threshold, str(weekoff), ', '.join([str(d) for d in holiday_dates]), datetime.now().strftime('%Y-%m-%d %H:%M:%S'), len(employees), f"{all_dates[0]} to {all_dates[-1]}" if all_dates else ""]
        }
        config_df = pd.DataFrame(config_data)

        if output_path:
        save_formatted_excel(output_path, cleaned_export, daily_df, matrix_df, summary_df, config_df, company_name)

    return {
        'cleaned': cleaned_export,
        'daily': daily_df,
        'matrix': matrix_df,
        'summary': summary_df,
        'config': config_df,
        'meta': meta,
    }

def save_formatted_excel(output_path, cleaned_df, daily_df, matrix_df, summary_df, config_df, company_name):
    with pd.ExcelWriter(output_path, engine='openpyxl') as writer:
        matrix_df.to_excel(writer, sheet_name='Daily Matrix', index=False)
        summary_df.to_excel(writer, sheet_name='Monthly Summary', index=False)
        daily_df.to_excel(writer, sheet_name='Attendance Export logs', index=False)
        cleaned_df.to_excel(writer, sheet_name='Cleaned Logs', index=False)
        config_df.to_excel(writer, sheet_name='Config & Holidays', index=False)
