import zipfile

f_bad = r'd:\attendance\attendance - Copy\attendance\attendance\backend\api\Calculations_2026_08.xlsx'
with zipfile.ZipFile(f_bad, 'r') as z:
    xml = z.read('xl/worksheets/sheet1.xml').decode('utf-8')
    idx = xml.find('r="1891"')
    print(xml[idx:])
