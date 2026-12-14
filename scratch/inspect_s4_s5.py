import openpyxl

p = r'd:\A_WORK\excel\OFFICIAL\calculations.xlsx'
wb = openpyxl.load_workbook(p, data_only=False)

for sname in ['File format to upload', 'Leave rules']:
    ws = wb[sname]
    print(f"\n=== EXACT CELLS IN '{sname}' ===")
    for r in range(1, ws.max_row + 1):
        row_vals = [(openpyxl.utils.get_column_letter(c) + str(r), ws.cell(r, c).value) for c in range(1, ws.max_column + 1) if ws.cell(r, c).value is not None]
        if row_vals:
            print(f"Row {r}: {row_vals}")
    print("Merged cells:", [str(m) for m in ws.merged_cells.ranges])
