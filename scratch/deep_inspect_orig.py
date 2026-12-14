import zipfile
import xml.etree.ElementTree as ET

p = r'd:\attendance\attendance\Calculations_2026_08.xlsx'

with zipfile.ZipFile(p, 'r') as z:
    ns = {'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    
    # 1. Styles
    styles_root = ET.fromstring(z.read('xl/styles.xml'))
    print('--- FONTS ---')
    for i, f in enumerate(styles_root.findall('main:fonts/main:font', ns)):
        name = f.find('main:name', ns).attrib.get('val') if f.find('main:name', ns) is not None else None
        sz = f.find('main:sz', ns).attrib.get('val') if f.find('main:sz', ns) is not None else None
        b = f.find('main:b', ns) is not None
        color_el = f.find('main:color', ns)
        color = color_el.attrib if color_el is not None else None
        print(f"Font {i}: name={name}, sz={sz}, bold={b}, color={color}")
        
    print('\n--- FILLS ---')
    for i, f in enumerate(styles_root.findall('main:fills/main:fill', ns)):
        pf = f.find('main:patternFill', ns)
        ft = pf.attrib.get('patternType') if pf is not None else None
        fg = pf.find('main:fgColor', ns).attrib if pf is not None and pf.find('main:fgColor', ns) is not None else None
        bg = pf.find('main:bgColor', ns).attrib if pf is not None and pf.find('main:bgColor', ns) is not None else None
        print(f"Fill {i}: pattern={ft}, fg={fg}, bg={bg}")

    print('\n--- CELL XFS ---')
    for i, x in enumerate(styles_root.findall('main:cellXfs/main:xf', ns)):
        fid = x.attrib.get('fontId')
        fillid = x.attrib.get('fillId')
        bid = x.attrib.get('borderId')
        align_el = x.find('main:alignment', ns)
        align = align_el.attrib if align_el is not None else None
        print(f"XF {i}: font={fid}, fill={fillid}, border={bid}, align={align}")

    # Inspect each worksheet
    wb_root = ET.fromstring(z.read('xl/workbook.xml'))
    sheet_els = wb_root.findall('main:sheets/main:sheet', ns)
    
    for s_idx, s_el in enumerate(sheet_els, 1):
        s_name = s_el.attrib.get('name')
        sheet_path = f'xl/worksheets/sheet{s_idx}.xml'
        s_root = ET.fromstring(z.read(sheet_path))
        print(f"\n========================================================")
        print(f"SHEET {s_idx}: {s_name} ({sheet_path})")
        print(f"========================================================")
        
        # Dimensions
        dim = s_root.find('main:dimension', ns)
        print("Dimension:", dim.attrib.get('ref') if dim is not None else None)
        
        # Cols (widths)
        cols = s_root.findall('main:cols/main:col', ns)
        if cols:
            print(f"Cols defined ({len(cols)}):")
            for c in cols[:10]:
                print(f"  col min={c.attrib.get('min')} max={c.attrib.get('max')} width={c.attrib.get('width')}")
        else:
            print("No custom cols defined.")
            
        # Rows inspection
        rows = s_root.findall('main:sheetData/main:row', ns)
        print(f"Total rows: {len(rows)}")
        for r in rows[:12]:
            r_num = r.attrib.get('r')
            r_ht = r.attrib.get('ht')
            c_list = []
            for c in r.findall('main:c', ns):
                c_ref = c.attrib.get('r')
                s_attr = c.attrib.get('s')
                t_attr = c.attrib.get('t')
                v_el = c.find('main:v', ns)
                t_el = c.find('main:is/main:t', ns)
                v = v_el.text if v_el is not None else (t_el.text if t_el is not None else '')
                c_list.append((c_ref, s_attr, t_attr, v))
            first_few = [f"{cr}(s={s},t={t}):{val}" for cr, s, t, val in c_list[:8]]
            print(f"  Row {r_num} (ht={r_ht}, num_cells={len(c_list)}): {first_few}")
