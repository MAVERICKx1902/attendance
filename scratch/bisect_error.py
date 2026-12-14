import os, win32com.client, openpyxl

excel = win32com.client.Dispatch('Excel.Application')
excel.Visible = False
excel.DisplayAlerts = False

def test_file(xlsx_path):
    try:
        wb = excel.Workbooks.Open(os.path.abspath(xlsx_path))
        wb.Close(False)
        return True
    except Exception as e:
        return False

# Load bad file and test different row counts
wb = openpyxl.load_workbook('backend/api/Calculations_2026_08.xlsx')
ws = wb['Monthly_BasicReportForEmployee']
total_rows = ws.max_row
print(f"Total rows in ws: {total_rows}")

for test_count in [500, 1000, 1500, 1800, 1885, 1890, 1895, total_rows]:
    # Make a copy
    wb_test = openpyxl.load_workbook('backend/api/Calculations_2026_08.xlsx')
    ws_test = wb_test['Monthly_BasicReportForEmployee']
    if ws_test.max_row > test_count:
        ws_test.delete_rows(test_count + 1, ws_test.max_row - test_count)
    
    test_path = f'scratch/test_{test_count}.xlsx'
    wb_test.save(test_path)
    ok = test_file(test_path)
    print(f"Rows {test_count}: {'SUCCESS' if ok else 'FAILED'}")
    if os.path.exists(test_path):
        os.remove(test_path)

excel.Quit()
