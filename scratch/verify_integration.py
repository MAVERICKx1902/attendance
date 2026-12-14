import json
import os
from collections import Counter

json_path = os.path.join(r'd:\attendance\attendance\HMS-Tracker-UI\public\processed_hr_data.json')
print(f"Loading {json_path}...")
with open(json_path, 'r', encoding='utf-8') as f:
    data = json.load(f)

employees = data.get('employees', [])
logs = data.get('attendanceLogs', [])

print(f"\n--- EMPLOYEE VERIFICATION ---")
print(f"Total Employee records: {len(employees)}")

status_counts = Counter()
missing_status = 0
for emp in employees:
    st = emp.get('status')
    if not st:
        missing_status += 1
    else:
        status_counts[st] += 1

print(f"Status Breakdown: {dict(status_counts)}")
print(f"Missing Status count: {missing_status}")

# Sample employees from both categories
working_samples = [e for e in employees if e.get('status') == 'Working'][:3]
resigned_samples = [e for e in employees if e.get('status') == 'Resigned'][:3]
print("\nSample Working Employees:")
for e in working_samples:
    print(f"  ID: {e['emp_id']}, Code: {e.get('emp_code')}, Name: {e['emp_name']}, Dept: {e['department']}, Status: {e['status']}")

print("\nSample Resigned Employees:")
for e in resigned_samples:
    print(f"  ID: {e['emp_id']}, Code: {e.get('emp_code')}, Name: {e['emp_name']}, Dept: {e['department']}, Status: {e['status']}")

print(f"\n--- ATTENDANCE TIMELINE VERIFICATION ---")
print(f"Total Attendance Logs: {len(logs)}")

dates = [l['date'] for l in logs if l.get('date')]
min_date = min(dates) if dates else None
max_date = max(dates) if dates else None
print(f"Date Range: {min_date} to {max_date}")

sept_dates = Counter()
for l in logs:
    d = l.get('date', '')
    if d.startswith('2026-09'):
        sept_dates[d] += 1

print("\nSeptember 2026 Daily Log Distribution (up to cutoff):")
for d in sorted(sept_dates.keys()):
    print(f"  {d}: {sept_dates[d]} logs")

print(f"\nCutoff check passed? {max_date == '2026-09-18'}")
