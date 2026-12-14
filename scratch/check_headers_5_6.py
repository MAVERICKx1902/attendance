import zipfile, xml.etree.ElementTree as ET

p = r'd:\A_WORK\excel\OFFICIAL\calculations.xlsx'
with zipfile.ZipFile(p, 'r') as z:
    ns = {'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    sst = ET.fromstring(z.read('xl/sharedStrings.xml'))
    s_list = [t.text if t.text is not None else '' for t in sst.findall('.//main:t', ns)]
    s1 = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
    
    for r_idx in [5, 6]:
        r = s1.find(f"main:sheetData/main:row[@r='{r_idx}']", ns)
        cells = []
        for c in r.findall('main:c', ns):
            cr = c.attrib.get('r')
            v = c.find('main:v', ns)
            val = v.text if v is not None else ''
            if c.attrib.get('t') == 's' and val.isdigit(): val = s_list[int(val)]
            cells.append((cr, val))
        print(f"Row {r_idx} all cells:")
        print(cells)
