import openpyxl

p = r'd:\A_WORK\excel\OFFICIAL\calculations.xlsx'
wb = openpyxl.load_workbook(p, data_only=False)

ws2 = wb['Attendance Export logs']
print('=== SHEET 2 STYLES ===')
print('Row 1 height:', ws2.row_dimensions[1].height)
print('Col widths (first 10):', {c: ws2.column_dimensions[openpyxl.utils.get_column_letter(c)].width for c in range(1, 11) if openpyxl.utils.get_column_letter(c) in ws2.column_dimensions})
print('A1 font:', ws2['A1'].font.__dict__)
print('A1 fill:', ws2['A1'].fill.__dict__)
print('A1 alignment:', ws2['A1'].alignment.__dict__)
print('A1 border:', ws2['A1'].border.__dict__)

print('\nA2 font:', ws2['A2'].font.__dict__)
print('A2 fill:', ws2['A2'].fill.__dict__)
print('A2 alignment:', ws2['A2'].alignment.__dict__)
print('A2 border:', ws2['A2'].border.__dict__)

ws3 = wb['Leave Summary']
print('\n=== SHEET 3 STYLES ===')
print('A1 font:', ws3['A1'].font.__dict__)
print('A1 fill:', ws3['A1'].fill.__dict__)
print('A1 border:', ws3['A1'].border.__dict__)
print('Col widths:', {c: ws3.column_dimensions[openpyxl.utils.get_column_letter(c)].width for c in range(1, 12) if openpyxl.utils.get_column_letter(c) in ws3.column_dimensions})
