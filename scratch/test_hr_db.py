import os, glob
import pandas as pd

for path in ['docs/resources/calculations.xlsx', 'docs/resources/HR Database.xlsx', 'scratch/calculations.xlsx', 'scratch/HR Database.xlsx']:
    if os.path.exists(path):
        print("=== File:", path, "===")
        try:
            xls = pd.ExcelFile(path)
            for s in xls.sheet_names:
                df = pd.read_excel(xls, s)
                print(f" Sheet '{s}' ({len(df)} rows): {df.columns.tolist()}")
        except Exception as e:
            print(" Error reading:", e)
