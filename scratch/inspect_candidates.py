import zipfile
import xml.etree.ElementTree as ET

paths = [
    r'd:\A_WORK\excel\OFFICIAL\calculations.xlsx',
    r'd:\attendance\attendance\Calculations_2026_07.xlsx',
    r'd:\attendance\attendance\Calculations_2026_08.xlsx'
]

for p in paths:
    print('==============================================')
    print('PATH:', p)
    with zipfile.ZipFile(p, 'r') as z:
        ns = {'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
        wb_root = ET.fromstring(z.read('xl/workbook.xml'))
        sheets = [s.attrib['name'] for s in wb_root.findall('main:sheets/main:sheet', ns)]
        print('Sheets:', sheets)
        
        # Check sheet 1
        s1 = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
        dim = s1.find('main:dimension', ns)
        print('Sheet 1 dim:', dim.attrib.get('ref') if dim is not None else None)
        
        # Check cols
        cols = s1.findall('main:cols/main:col', ns)
        print(f'Sheet 1 custom cols ({len(cols)}):', [(c.attrib.get('min'), c.attrib.get('max'), c.attrib.get('width')) for c in cols[:5]])
        
        # Row heights / spacing:
        for r in s1.findall('main:sheetData/main:row', ns)[:10]:
            r_num = r.attrib.get('r')
            cells = []
            for c in r.findall('main:c', ns):
                v_el = c.find('main:v', ns)
                t_el = c.find('main:is/main:t', ns)
                val = v_el.text if v_el is not None else (t_el.text if t_el is not None else '')
                cells.append(f"{c.attrib.get('r')}:{val}")
            print(f'  Row {r_num}: {cells[:6]}')
