import zipfile
import xml.etree.ElementTree as ET

p = r'd:\A_WORK\excel\OFFICIAL\calculations.xlsx'
with zipfile.ZipFile(p, 'r') as z:
    ns = {'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    
    # Check shared strings
    if 'xl/sharedStrings.xml' in z.namelist():
        sst = ET.fromstring(z.read('xl/sharedStrings.xml'))
        s_list = [t.text if t.text is not None else '' for t in sst.findall('.//main:t', ns)]
        print(f"Shared strings count: {len(s_list)}")
        print(f"First 50 strings: {s_list[:50]}")
    else:
        s_list = []
        print("No shared strings file.")

    # Check sheet 1
    s1 = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
    print('Sheet 1 dim:', s1.find('main:dimension', ns).attrib)
    
    # Cols
    cols = s1.findall('main:cols/main:col', ns)
    print(f'Sheet 1 cols ({len(cols)}):')
    for c in cols:
        print(f"  Col {c.attrib.get('min')}-{c.attrib.get('max')}: width={c.attrib.get('width')}")
        
    # Merge cells
    mc = s1.findall('main:mergeCells/main:mergeCell', ns)
    print(f'Sheet 1 mergeCells ({len(mc)}):')
    for m in mc:
        print('  Merge:', m.attrib.get('ref'))
        
    # Styles
    styles_root = ET.fromstring(z.read('xl/styles.xml'))
    fonts = styles_root.findall('main:fonts/main:font', ns)
    print(f"\nFonts ({len(fonts)}):")
    for i, f in enumerate(fonts):
        n = f.find('main:name', ns).attrib.get('val') if f.find('main:name', ns) is not None else ''
        sz = f.find('main:sz', ns).attrib.get('val') if f.find('main:sz', ns) is not None else ''
        b = f.find('main:b', ns) is not None
        c = f.find('main:color', ns).attrib if f.find('main:color', ns) is not None else ''
        print(f"  Font {i}: {n} {sz}pt bold={b} color={c}")
        
    fills = styles_root.findall('main:fills/main:fill', ns)
    print(f"\nFills ({len(fills)}):")
    for i, f in enumerate(fills):
        pf = f.find('main:patternFill', ns)
        pt = pf.attrib.get('patternType') if pf is not None else ''
        fg = pf.find('main:fgColor', ns).attrib if pf is not None and pf.find('main:fgColor', ns) is not None else ''
        print(f"  Fill {i}: type={pt} fg={fg}")
        
    borders = styles_root.findall('main:borders/main:border', ns)
    print(f"\nBorders ({len(borders)}):")
    for i, b in enumerate(borders):
        edges = []
        for edge in ['left', 'right', 'top', 'bottom']:
            el = b.find(f'main:{edge}', ns)
            if el is not None and el.attrib.get('style'):
                edges.append(f"{edge}:{el.attrib.get('style')}")
        print(f"  Border {i}: {', '.join(edges) if edges else 'None'}")
        
    cell_xfs = styles_root.findall('main:cellXfs/main:xf', ns)
    print(f"\nCellXfs ({len(cell_xfs)}):")
    for i, x in enumerate(cell_xfs):
        print(f"  XF {i}: font={x.attrib.get('fontId')} fill={x.attrib.get('fillId')} border={x.attrib.get('borderId')} align={x.find('main:alignment', ns).attrib if x.find('main:alignment', ns) is not None else ''}")

    # Inspect first 10 rows with resolved string values and styles
    print(f"\nFirst 10 rows of Sheet 1:")
    for r in s1.findall('main:sheetData/main:row', ns)[:10]:
        r_num = r.attrib.get('r')
        r_ht = r.attrib.get('ht')
        cells = []
        for c in r.findall('main:c', ns):
            cr = c.attrib.get('r')
            s_idx = c.attrib.get('s')
            t_type = c.attrib.get('t')
            v_val = c.find('main:v', ns)
            if v_val is not None:
                val = v_val.text
                if t_type == 's' and val is not None and val.isdigit():
                    val = s_list[int(val)]
            else:
                val = ''
            cells.append(f"{cr}(xf={s_idx}):{repr(val)}")
        print(f"  Row {r_num} (ht={r_ht}): {cells[:10]}")
