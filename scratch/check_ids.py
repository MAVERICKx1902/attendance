import re

with open(r'HMS-Tracker-UI\src\components\shared\ModernLiquidLoginForm.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

html_match = re.search(r'const EMBEDDED_HTML = `(.*?)`;\n\nexport function', text, re.DOTALL)
if not html_match:
    print('Failed to find EMBEDDED_HTML')
    exit(1)
html = html_match.group(1)

html_ids = set(re.findall(r'id=["\']([^"\']+)["\']', html))
print('HTML IDs found:', len(html_ids), sorted(html_ids))

script_match = re.search(r'try {\n(.*?)\n\n      cleanupEngine =', text, re.DOTALL)
if not script_match:
    print('Failed to find script')
    exit(1)
script = script_match.group(1)

get_ids = set(re.findall(r'document\.getElementById\(["\']([^"\']+)["\']\)', script))
print('Script getElementById IDs found:', len(get_ids), sorted(get_ids))

missing_ids = get_ids - html_ids
print('MISSING IDs in HTML:', missing_ids)
