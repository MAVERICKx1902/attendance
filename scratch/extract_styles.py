import openpyxl

p = r'd:\A_WORK\excel\OFFICIAL\calculations.xlsx'
wb = openpyxl.load_workbook(p, data_only=False)

ws1 = wb['Monthly_BasicReportForEmployee']
print('=== SHEET 1 STYLES ===')
print('A2 font:', ws1['A2'].font.__dict__)
print('A2 fill:', ws1['A2'].fill.__dict__)
print('A2 alignment:', ws1['A2'].alignment.__dict__)
print('A2 border:', ws1['A2'].border.__dict__)

print('\nD5 (Dates header) font:', ws1['D5'].font.__dict__)
print('D5 fill:', ws1['D5'].fill.__dict__)
print('D5 alignment:', ws1['D5'].alignment.__dict__)
print('D5 border:', ws1['D5'].border.__dict__)

print('\nA6 (No header) font:', ws1['A6'].font.__dict__)
print('A6 fill:', ws1['A6'].fill.__dict__)
print('A6 alignment:', ws1['A6'].alignment.__dict__)
print('A6 border:', ws1['A6'].border.__dict__)

print('\nA7 (Data row) font:', ws1['A7'].font.__dict__)
print('A7 fill:', ws1['A7'].fill.__dict__)
print('A7 alignment:', ws1['A7'].alignment.__dict__)
print('A7 border:', ws1['A7'].border.__dict__)
print('D7 (Status cell) border:', ws1['D7'].border.__dict__)
print('D7 alignment:', ws1['D7'].alignment.__dict__)
