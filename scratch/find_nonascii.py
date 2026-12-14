import zipfile

f_bad = r'd:\attendance\attendance - Copy\attendance\attendance\backend\api\Calculations_2026_08.xlsx'
with zipfile.ZipFile(f_bad, 'r') as z:
    for name in z.namelist():
        xml = z.read(name).decode('utf-8', errors='replace')
        non_ascii = set(c for c in xml if ord(c) > 127)
        if non_ascii:
            print(f'{name} has non-ASCII characters: {[c for c in non_ascii]}')
