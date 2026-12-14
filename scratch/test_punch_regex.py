import re

samples = [
    '08:13:40(in),',
    '05:52:21(in),14:31:59(out),',
    '09:20:17(in),12:59:34(out),13:27:47(in),18:10:39(out),',
    '08:39:32(in),09:54:19(out),10:05:12(in),13:28:00(out),13:57:41(in),17:24:46(out),',
    '',
    None
]

for s in samples:
    if not s:
        print(f"Empty: {s}")
        continue
    matches = re.findall(r'(\d{1,2}:\d{2}(?::\d{2})?)\s*(?:\(([a-zA-Z]+)\))?', s)
    punches = [m[0] for m in matches]
    details = [{"time": m[0], "type": m[1].lower() if m[1] else "in"} for m in matches]
    print(f"Sample: {s} -> {len(punches)} punches: {punches}")
    print(f"  Details: {details}")
