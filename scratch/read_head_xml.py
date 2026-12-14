import zipfile
import xml.etree.ElementTree as ET

xlsx_path = r'D:\A_WORK\excel\OFFICIAL\Latest_Employee_Dump_18-09-26.xlsx'

with zipfile.ZipFile(xlsx_path, 'r') as z:
    with z.open('xl/worksheets/sheet2.xml') as f:
        # Read the first 4000 bytes
        content = f.read(4000).decode('utf-8', errors='ignore')
        print("First 4000 chars of sheet2.xml:")
        print(content[:2500])
