import zipfile

f_bad = r'd:\attendance\attendance - Copy\attendance\attendance\backend\api\Calculations_2026_08.xlsx'
with zipfile.ZipFile(f_bad, 'r') as z:
    raw_bytes = z.read('xl/worksheets/sheet1.xml')
    print('Raw bytes len:', len(raw_bytes))
    target = 3733831
    print('At raw byte 3733831:')
    print(raw_bytes[target-50:target+50])
    
    text = raw_bytes.decode('utf-8')
    print('\nAt char 3733831:')
    print(text[target-50:target+50])
