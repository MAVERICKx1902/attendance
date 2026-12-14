import requests

res = requests.get("http://localhost:5001/api/attendance?month=2026-09")
data = res.json()

print("Success:", data.get("success"))
matrix = data.get("matrix", [])
print(f"Total matrix rows: {len(matrix)}")

# Check values for 2026-09-14 in matrix
counts_14 = {}
absent_emps = []
for row in matrix:
    val = row.get("2026-09-14")
    counts_14[val] = counts_14.get(val, 0) + 1
    if val == "A":
        absent_emps.append(row.get("emp_name"))

print("Matrix values on 2026-09-14:")
for k, v in sorted(counts_14.items(), key=lambda x: str(x[0])):
    print(f"  {k}: {v}")

if absent_emps:
    print(f"WARNING: Still {len(absent_emps)} absent on 2026-09-14: {absent_emps[:5]}")
else:
    print("SUCCESS: 0 employees marked Absent on 2026-09-14!")

# Check daily list on 2026-09-14
daily = data.get("daily", [])
daily_14 = [d for d in daily if d.get("date") == "2026-09-14"]
print(f"Total daily records on 2026-09-14: {len(daily_14)}")
daily_counts = {}
for d in daily_14:
    st = d.get("status")
    daily_counts[st] = daily_counts.get(st, 0) + 1
print("Daily statuses on 2026-09-14:")
for k, v in daily_counts.items():
    print(f"  {k}: {v}")

# Check summary holiday counts
summary = data.get("summary", [])
avg_h = sum(s.get("Holidays (H)", 0) for s in summary) / len(summary) if summary else 0
print(f"Average holiday count per employee in Sept: {avg_h:.2f}")
