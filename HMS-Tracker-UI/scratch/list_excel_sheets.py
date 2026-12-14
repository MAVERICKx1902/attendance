import openpyxl
import os

for fname in os.listdir("d:/attendance/attendance"):
    if fname.endswith(".xlsx"):
        try:
            wb = openpyxl.load_workbook(os.path.join("d:/attendance/attendance", fname), read_only=True)
            print(fname, "sheets:", wb.sheetnames)
        except Exception as e:
            print(fname, "error:", e)
