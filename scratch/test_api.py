import urllib.request
import json

try:
    with urllib.request.urlopen('http://localhost:5000/api/health') as resp:
        print("Live Backend /api/health:")
        print(json.dumps(json.loads(resp.read().decode('utf-8')), indent=2))

    with urllib.request.urlopen('http://localhost:5000/api/months') as resp:
        months_data = json.loads(resp.read().decode('utf-8'))
        print("\nLive Backend /api/months:")
        for m in months_data.get('months', []):
            print(f"  {m['month']} ({m['label']}): {m['logs_count']} logs | Range: {m['start_date']} to {m['end_date']}")
except Exception as e:
    print("API Error:", e)
