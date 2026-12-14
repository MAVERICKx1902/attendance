import json

json_path = r"d:\attendance\attendance\HMS-Tracker-UI\public\processed_hr_data.json"

with open(json_path, "r", encoding="utf-8") as f:
    data = json.load(f)

logs = data.get("attendanceLogs", [])
sep14_logs = [l for l in logs if str(l.get("date", "")).startswith("2026-09-14")]
print(f"Total logs on 2026-09-14: {len(sep14_logs)}")

statuses = {}
for l in sep14_logs:
    st = (l.get("status"), l.get("detailed_status_code"))
    statuses[st] = statuses.get(st, 0) + 1

print("Distribution on 2026-09-14 in JSON:")
for k, v in statuses.items():
    print(f"  {k}: {v}")
