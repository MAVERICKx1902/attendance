import re, subprocess

with open(r'HMS-Tracker-UI\src\components\shared\ModernLiquidLoginForm.tsx', 'r', encoding='utf-8') as f:
    code = f.read()

match = re.search(r'try {\n(.*?)\n\n      cleanupEngine =', code, re.DOTALL)
script = match.group(1)

with open(r'scratch\temp_script.js', 'w', encoding='utf-8') as f:
    f.write(script)

res = subprocess.run(['node', '--check', r'scratch\temp_script.js'], capture_output=True, text=True)
print('Node check returncode:', res.returncode)
if res.stderr:
    print('Node stderr:', res.stderr)
else:
    print('Syntax is 100% valid JavaScript!')
