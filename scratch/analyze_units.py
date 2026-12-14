import zipfile
import xml.etree.ElementTree as ET

p = r'd:\A_WORK\excel\OFFICIAL\calculations.xlsx'
with zipfile.ZipFile(p, 'r') as z:
    ns = {'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    sst = ET.fromstring(z.read('xl/sharedStrings.xml'))
    s_list = [t.text if t.text is not None else '' for t in sst.findall('.//main:t', ns)]
    
    s1 = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
    
    current_unit = "Unknown"
    unit_emps = {}
    
    for r in s1.findall('main:sheetData/main:row', ns):
        r_num = int(r.attrib.get('r'))
        # Check if row has unit title in A
        cA = r.find("main:c[@r='A" + str(r_num) + "']", ns)
        if cA is not None:
            v_val = cA.find('main:v', ns)
            t_type = cA.attrib.get('t')
            val = ''
            if v_val is not None:
                val = v_val.text
                if t_type == 's' and val is not None and val.isdigit():
                    val = s_list[int(val)]
            if val in ['Plot 182', 'Plot 21 & 22', 'Plot 263(D)', 'SVJ HR']:
                current_unit = val
                unit_emps[current_unit] = []
                print(f"\n--- Found Unit: {current_unit} at row {r_num} ---")
                continue
                
        # If it's a data row, let's grab Code (col B) and Name (col C)
        cB = r.find("main:c[@r='B" + str(r_num) + "']", ns)
        cC = r.find("main:c[@r='C" + str(r_num) + "']", ns)
        if cB is not None and cC is not None:
            vb = cB.find('main:v', ns)
            tb = cB.attrib.get('t')
            code = vb.text if vb is not None else ''
            if tb == 's' and code.isdigit(): code = s_list[int(code)]
            
            vc = cC.find('main:v', ns)
            tc = cC.attrib.get('t')
            name = vc.text if vc is not None else ''
            if tc == 's' and name.isdigit(): name = s_list[int(name)]
            
            if code not in ['Code', ''] and name not in ['Emp Name', '']:
                unit_emps[current_unit].append((r_num, code, name))

for u, emps in unit_emps.items():
    print(f"Unit {u}: {len(emps)} employees. First 3: {emps[:3]}, Last 3: {emps[-3:]}")
