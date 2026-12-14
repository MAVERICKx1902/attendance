import zipfile, xml.etree.ElementTree as ET

p = r'd:\A_WORK\excel\OFFICIAL\calculations.xlsx'
with zipfile.ZipFile(p, 'r') as z:
    ns = {'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    sst = ET.fromstring(z.read('xl/sharedStrings.xml'))
    s_list = [t.text if t.text is not None else '' for t in sst.findall('.//main:t', ns)]
    
    for s_idx in [2, 3]:
        s_root = ET.fromstring(z.read(f'xl/worksheets/sheet{s_idx}.xml'))
        rows = s_root.findall('main:sheetData/main:row', ns)
        print(f'=== Sheet {s_idx} first 5 rows ===')
        for r in rows[:5]:
            r_num = r.attrib.get('r')
            cells = []
            for c in r.findall('main:c', ns):
                v_el = c.find('main:v', ns)
                val = v_el.text if v_el is not None else ''
                if c.attrib.get('t') == 's' and val.isdigit(): val = s_list[int(val)]
                cells.append(f"{c.attrib.get('r')}:{repr(val)}")
            print(f'Row {r_num}: {cells[:7]}')
