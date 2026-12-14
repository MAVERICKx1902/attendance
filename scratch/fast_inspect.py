import zipfile
import xml.etree.ElementTree as ET
import time
from datetime import datetime, timedelta

t0 = time.time()
xlsx_path = r'D:\A_WORK\excel\OFFICIAL\Latest_Employee_Dump_18-09-26.xlsx'

with zipfile.ZipFile(xlsx_path, 'r') as z:
    # list sheet targets
    workbook_xml = z.read('xl/workbook.xml')
    rels_xml = z.read('xl/_rels/workbook.xml.rels')
    
    # parse sheet names to rId
    root_wb = ET.fromstring(workbook_xml)
    sheets_elem = root_wb.find('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}sheets')
    sheet_map = {}
    for s in sheets_elem:
        sheet_map[s.attrib.get('name')] = s.attrib.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')
        
    root_rels = ET.fromstring(rels_xml)
    rel_map = {}
    for r in root_rels:
        rel_map[r.attrib.get('Id')] = r.attrib.get('Target')
        
    print("Sheets in workbook:", sheet_map)
    att_rid = sheet_map.get('Attendance Logs')
    att_target = rel_map.get(att_rid)
    if not att_target.startswith('xl/'):
        att_target = 'xl/' + att_target
    print("Attendance target file in zip:", att_target)

print(f"Parsed structure in {time.time() - t0:.2f}s")
