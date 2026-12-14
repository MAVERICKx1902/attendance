import zipfile, os, win32com.client

bad_path = r'd:\attendance\attendance - Copy\attendance\attendance\backend\api\Calculations_2026_08.xlsx'
clean_path = r'd:\attendance\attendance - Copy\attendance\attendance\scratch\test_clean.xlsx'

# Mapping of special fraction characters to ascii
replacements = {
    '½': '1/2',
    '¾': '3/4',
    '¼': '1/4',
}

with zipfile.ZipFile(bad_path, 'r') as zin, zipfile.ZipFile(clean_path, 'w', compression=zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        content = zin.read(item.filename)
        if item.filename.endswith('.xml'):
            text = content.decode('utf-8')
            for k, v in replacements.items():
                text = text.replace(k, v)
            content = text.encode('utf-8')
        zout.writestr(item, content)

print('Created clean xlsx, now opening with Excel COM...')
excel = win32com.client.DispatchEx('Excel.Application')
excel.Visible = False
excel.DisplayAlerts = False
try:
    wb = excel.Workbooks.Open(os.path.abspath(clean_path))
    print('SUCCESS! Opened without error! Sheets:', [s.Name for s in wb.Sheets])
    wb.Close(False)
except Exception as e:
    print('STILL FAILED:', e)
finally:
    excel.Quit()
