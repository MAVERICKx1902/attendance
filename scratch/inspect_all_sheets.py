import zipfile
import xml.etree.ElementTree as ET

p = r'd:\A_WORK\excel\OFFICIAL\calculations.xlsx'

with zipfile.ZipFile(p, 'r') as z:
    ns = {'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    wb_root = ET.fromstring(z.read('xl/workbook.xml'))
    sheets = wb_root.findall('main:sheets/main:sheet', ns)
    
    for s_idx, s_el in enumerate(sheets, 1):
        s_name = s_el.attrib['name']
        spath = f'xl/worksheets/sheet{s_idx}.xml'
        s_root = ET.fromstring(z.read(spath))
        dim = s_root.find('main:dimension', ns).attrib.get('ref')
        cols = s_root.findall('main:cols/main:col', ns)
        merges = s_root.findall('main:mergeCells/main:mergeCell', ns)
        rows = s_root.findall('main:sheetData/main:row', ns)
        print(f"Sheet {s_idx}: '{s_name}' | Dim: {dim} | Cols: {len(cols)} | Merges: {len(merges)} | Rows: {len(rows)}")
        # Check first 3 rows of each sheet
        for r in rows[:3]:
            r_num = r.attrib.get('r')
            cells = [c.attrib.get('r') for c in r.findall('main:c', ns)]
            print(f"   Row {r_num} (ht={r.attrib.get('ht')}): {len(cells)} cells ({cells[:5]}...)")
