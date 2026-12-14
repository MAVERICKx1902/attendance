import zipfile
import xml.etree.ElementTree as ET

paths = [
    r'd:\attendance\attendance\Calculations_2026_08.xlsx',
    r'd:\attendance\attendance - Copy\attendance\attendance\docs\resources\calculations.xlsx'
]

for p in paths:
    print('====================================================')
    print('ANALYZING:', p)
    print('====================================================')
    try:
        with zipfile.ZipFile(p, 'r') as z:
            wb_xml = ET.fromstring(z.read('xl/workbook.xml'))
            sheets = [s.attrib['name'] for s in wb_xml.findall('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}sheets/{http://schemas.openxmlformats.org/spreadsheetml/2006/main}sheet')]
            print('Sheets:', sheets)

            # Check Sheet 1 (Monthly_BasicReportForEmployee)
            s1_xml = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
            ns = {'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
            
            # Merged cells
            mc = s1_xml.findall('main:mergeCells/main:mergeCell', ns)
            print('Sheet 1 mergeCells count:', len(mc))
            for m in mc[:10]:
                print('  Merge:', m.attrib.get('ref'))

            # Col widths
            cols = s1_xml.findall('main:cols/main:col', ns)
            print('Sheet 1 cols count:', len(cols))
            for col in cols[:15]:
                print(f"  Col min={col.attrib.get('min')} max={col.attrib.get('max')} width={col.attrib.get('width')} customWidth={col.attrib.get('customWidth')}")

            # First 10 rows
            rows = s1_xml.findall('main:sheetData/main:row', ns)
            print('Sheet 1 total rows:', len(rows))
            for r in rows[:10]:
                r_num = r.attrib.get('r')
                r_ht = r.attrib.get('ht')
                cells = []
                for c in r.findall('main:c', ns):
                    c_ref = c.attrib.get('r')
                    c_s = c.attrib.get('s')
                    # get val
                    v = c.find('main:v', ns)
                    t_el = c.find('main:is/main:t', ns)
                    val = v.text if v is not None else (t_el.text if t_el is not None else None)
                    cells.append(f"{c_ref}(s={c_s}):{val}")
                print(f"  Row {r_num} (ht={r_ht}): {cells[:10]}")

            # Check styles
            styles_xml = ET.fromstring(z.read('xl/styles.xml'))
            fonts = styles_xml.findall('main:fonts/main:font', ns)
            fills = styles_xml.findall('main:fills/main:fill', ns)
            borders = styles_xml.findall('main:borders/main:border', ns)
            cell_xfs = styles_xml.findall('main:cellXfs/main:xf', ns)
            print(f"Styles: fonts={len(fonts)}, fills={len(fills)}, borders={len(borders)}, cellXfs={len(cell_xfs)}")
    except Exception as e:
        print('Error:', e)
