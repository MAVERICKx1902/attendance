import os
import win32com.client
from export_month_to_calculations import export_month_calculations

test_out = r'd:\attendance\attendance - Copy\attendance\attendance\scratch\Calculations_2026_08_sanitized.xlsx'
print('Generating export...')
export_month_calculations('2026-08', output_path=test_out)

print('\nTesting open with Microsoft Excel COM (DisplayAlerts=False)...')
excel = win32com.client.DispatchEx('Excel.Application')
excel.Visible = False
excel.DisplayAlerts = False
try:
    wb = excel.Workbooks.Open(os.path.abspath(test_out))
    print(f'SUCCESS! Opened with 0 errors! Sheets: {[s.Name for s in wb.Sheets]}')
    
    # Check Mervin Ezekiel in sheet 1
    ws = wb.Sheets('Monthly_BasicReportForEmployee')
    found = False
    for r in range(7, 2000):
        code_val = str(ws.Cells(r, 2).Value or '')
        if '212230030' in code_val or 'Mervin' in str(ws.Cells(r, 3).Value or ''):
            name_val = ws.Cells(r, 3).Value
            # Day 1 is column 4 (D), Day 17 is col 20 (T), Day 18 is col 21 (U)
            day1_val = ws.Cells(r, 4).Value
            day17_val = ws.Cells(r, 20).Value
            day18_val = ws.Cells(r, 21).Value
            print(f'Verified row {r} for {name_val}:')
            print(f'  Day 1 (01-Aug): {repr(day1_val)}')
            print(f'  Day 17 (17-Aug): {repr(day17_val)}')
            print(f'  Day 18 (18-Aug): {repr(day18_val)}')
            found = True
            break
    if not found:
        print('Employee 212230030 not found in rows!')
        
    wb.Close(False)
except Exception as e:
    print('FAILED TO OPEN IN EXCEL:', e)
finally:
    excel.Quit()
