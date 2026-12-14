import zipfile
import xml.etree.ElementTree as ET

p = r'd:\A_WORK\excel\OFFICIAL\calculations.xlsx'
with zipfile.ZipFile(p, 'r') as z:
    ns = {'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    sst = ET.fromstring(z.read('xl/sharedStrings.xml'))
    s_list = [t.text if t.text is not None else '' for t in sst.findall('.//main:t', ns)]
    
    s1 = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
    
    rows_to_check = list(range(84, 92)) + list(range(423, 432)) + list(range(565, 575))
    
    for r in s1.findall('main:sheetData/main:row', ns):
        r_num = int(r.attrib.get('r'))
        if r_num in rows_to_check:
            r_ht = r.attrib.get('ht')
            cells = []
            for c in r.findall('main:c', ns):
                cr = c.attrib.get('r')
                t_type = c.attrib.get('t')
                v_val = c.find('main:v', ns)
                if v_val is not None:
                    val = v_val.text
                    if t_type == 's' and val is not None and val.isdigit():
                        val = s_list[int(val)]
                else:
                    val = ''
                cells.append(f"{cr}:{repr(val)}")
            print(f"Row {r_num} (ht={r_ht}, num_cells={len(cells)}): {cells[:5]}")
