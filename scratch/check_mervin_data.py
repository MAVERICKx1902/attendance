import requests

res = requests.get("http://localhost:5001/api/attendance?month=2026-09")
data = res.json()

mervin_matrix = [m for m in data.get("matrix", []) if "212230030" in str(m.get("emp_id")) or "MERVIN" in str(m.get("emp_name")).upper()]
print("Mervin Matrix Rows found:", len(mervin_matrix))
if mervin_matrix:
    print("Mervin Matrix Row:")
    for k, v in mervin_matrix[0].items():
        if k.startswith("2026-09") or k in ["emp_id", "emp_name", "doj"]:
            print(f"  {k}: {v}")

mervin_daily = [d for d in data.get("daily", []) if "212230030" in str(d.get("emp_id"))]
print("\nMervin Daily Logs found:", len(mervin_daily))
for d in mervin_daily[:5]:
    print(d)

mervin_summary = [s for s in data.get("summary", []) if "212230030" in str(s.get("emp_id")) or "MERVIN" in str(s.get("emp_name")).upper()]
print("\nMervin Summary Rows found:", len(mervin_summary))
if mervin_summary:
    print("Mervin Summary:", mervin_summary[0])
