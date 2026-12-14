import json

json_path = r"d:\attendance\attendance\HMS-Tracker-UI\public\processed_hr_data.json"

with open(json_path, "r", encoding="utf-8") as f:
    data = json.load(f)

logs = data.get("attendanceLogs", [])
employees = data.get("employees", [])

updated_cnt = 0
existing_sep14_emp_ids = set()

for l in logs:
    if str(l.get("date", "")).startswith("2026-09-14"):
        existing_sep14_emp_ids.add(str(l.get("emp_id", "")))
        if l.get("detailed_status_code") in ["HOA", "A", "Absent"] or l.get("status") in ["HOA", "A", "Absent"]:
            l["detailed_status_code"] = "HO"
            l["status"] = "HO"
            updated_cnt += 1

print(f"Updated {updated_cnt} logs on 2026-09-14 from HOA/A to HO")

# Add missing active employees for 2026-09-14
added_cnt = 0
for emp in employees:
    eid = str(emp.get("emp_id") or emp.get("id") or "")
    status = str(emp.get("status") or "Working").lower()
    doj = str(emp.get("doj") or emp.get("date_of_joining") or "")
    if status == "working" and doj and doj <= "2026-09-14" and eid not in existing_sep14_emp_ids:
        logs.append({
            "emp_id": eid,
            "date": "2026-09-14",
            "in_time": "",
            "out_time": "",
            "duration": "00:00:00",
            "detailed_status_code": "HO",
            "status": "HO",
            "p1_status": "HO",
            "p2_status": "HO",
            "p3_status": "HO"
        })
        existing_sep14_emp_ids.add(eid)
        added_cnt += 1

print(f"Added {added_cnt} missing logs for active employees on 2026-09-14")

with open(json_path, "w", encoding="utf-8") as f:
    json.dump(data, f)

print("Saved updated processed_hr_data.json successfully!")
