import zipfile, xml.etree.ElementTree as ET
import psycopg2
from export_month_to_calculations import DB_CONFIG

p = r'd:\A_WORK\excel\OFFICIAL\calculations.xlsx'
with zipfile.ZipFile(p, 'r') as z:
    ns = {'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    sst = ET.fromstring(z.read('xl/sharedStrings.xml'))
    s_list = [t.text if t.text is not None else '' for t in sst.findall('.//main:t', ns)]
    s_root = ET.fromstring(z.read('xl/worksheets/sheet3.xml'))
    
    excel_emp_comp = {}
    for r in s_root.findall('main:sheetData/main:row', ns)[1:]:
        c_code = r.find("main:c[@r='B" + r.attrib.get('r') + "']", ns)
        c_comp = r.find("main:c[@r='C" + r.attrib.get('r') + "']", ns)
        code = ''
        comp = ''
        if c_code is not None and c_code.find('main:v', ns) is not None:
            val = c_code.find('main:v', ns).text
            code = s_list[int(val)] if c_code.attrib.get('t') == 's' else val
        if c_comp is not None and c_comp.find('main:v', ns) is not None:
            val = c_comp.find('main:v', ns).text
            comp = s_list[int(val)] if c_comp.attrib.get('t') == 's' else val
        if code:
            excel_emp_comp[code] = comp

conn = psycopg2.connect(**DB_CONFIG)
cur = conn.cursor()
cur.execute('SELECT employee_code, company_id, location FROM employees;')
db_rows = cur.fetchall()
conn.close()

matches = 0
total = 0
for code, comp_id, loc_id in db_rows:
    code_str = str(code)
    if code_str in excel_emp_comp:
        total += 1
        x_comp = excel_emp_comp[code_str]
        # check
        # print first 10
        if total <= 10:
            print(f"Code {code_str}: Excel='{x_comp}', DB company_id={comp_id}, DB loc={loc_id}")

print(f"Total checked in both: {total}")
