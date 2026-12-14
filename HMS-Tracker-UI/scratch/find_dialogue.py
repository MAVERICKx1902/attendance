import json

with open(r'C:\Users\Mervin\.gemini\antigravity-ide\brain\d8cce9c1-2f1a-4dbe-91fa-226f1ab3f910\.system_generated\logs\transcript_full.jsonl', 'r', encoding='utf-8') as f:
    records = [json.loads(l) for l in f]

for i in range(len(records) - 1, -1, -1):
    r = records[i]
    if r.get('type') == 'USER_INPUT':
        print(f"User input at {i}: {r.get('content')[:150]}")
        for j in range(max(0, i-5), i):
            mr = records[j]
            if mr.get('content'):
                print(f"Model at {j}: {mr.get('content')[:300]}\n")
        break
