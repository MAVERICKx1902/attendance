import zipfile
import xml.etree.ElementTree as ET

p = r'd:\A_WORK\excel\OFFICIAL\calculations.xlsx'

with zipfile.ZipFile(p, 'r') as z:
    ns = {'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    sst = ET.fromstring(z.read('xl/sharedStrings.xml'))
    s_list = [t.text if t.text is not None else '' for t in sst.findall('.//main:t', ns)]
    
    styles_root = ET.fromstring(z.read('xl/styles.xml'))
    fonts = styles_root.findall('main:fonts/main:font', ns)
    fills = styles_root.findall('main:fills/main:fill', ns)
    borders = styles_root.findall('main:borders/main:border', ns)
    cell_xfs = styles_root.findall('main:cellXfs/main:xf', ns)

    def get_style_info(xf_id):
        if xf_id is None: return "Default"
        xf = cell_xfs[int(xf_id)]
        fid = int(xf.attrib.get('fontId', 0))
        fillid = int(xf.attrib.get('fillId', 0))
        bid = int(xf.attrib.get('borderId', 0))
        align = xf.find('main:alignment', ns)
        align_str = f"h={align.attrib.get('horizontal')},v={align.attrib.get('vertical')}" if align is not None else "no-align"
        
        f = fonts[fid]
        fn = f.find('main:name', ns).attrib.get('val', '') if f.find('main:name', ns) is not None else ''
        fsz = f.find('main:sz', ns).attrib.get('val', '') if f.find('main:sz', ns) is not None else ''
        fb = 'bold' if f.find('main:b', ns) is not None else 'normal'
        fc = f.find('main:color', ns).attrib if f.find('main:color', ns) is not None else {}
        
        pf = fills[fillid].find('main:patternFill', ns) if fillid < len(fills) else None
        pt = pf.attrib.get('patternType', '') if pf is not None else ''
        fg = pf.find('main:fgColor', ns).attrib if pf is not None and pf.find('main:fgColor', ns) is not None else {}
        
        return f"[Font: {fn} {fsz}pt {fb} {fc} | Fill: {pt} {fg} | Border: {bid} | Align: {align_str}]"

    wb_root = ET.fromstring(z.read('xl/workbook.xml'))
    for s_idx, s_el in enumerate(wb_root.findall('main:sheets/main:sheet', ns), 1):
        s_name = s_el.attrib['name']
        print(f"\n==========================================================================")
        print(f"SHEET {s_idx}: {s_name}")
        print(f"==========================================================================")
        spath = f'xl/worksheets/sheet{s_idx}.xml'
        s_root = ET.fromstring(z.read(spath))
        
        cols = s_root.findall('main:cols/main:col', ns)
        print(f"Columns defined ({len(cols)}):")
        for c in cols:
            print(f"  Col {c.attrib.get('min')}-{c.attrib.get('max')}: width={c.attrib.get('width')}")
            
        merges = s_root.findall('main:mergeCells/main:mergeCell', ns)
        print(f"Merged ranges ({len(merges)}): {[m.attrib.get('ref') for m in merges[:15]]}")
        
        rows = s_root.findall('main:sheetData/main:row', ns)
        print(f"Total rows: {len(rows)}")
        for r in rows[:15]:
            r_num = r.attrib.get('r')
            r_ht = r.attrib.get('ht')
            cells_info = []
            for c in r.findall('main:c', ns):
                cr = c.attrib.get('r')
                s_id = c.attrib.get('s')
                t_type = c.attrib.get('t')
                v_el = c.find('main:v', ns)
                val = v_el.text if v_el is not None else ''
                if t_type == 's' and val.isdigit(): val = s_list[int(val)]
                cells_info.append(f"{cr}:{repr(val)} {get_style_info(s_id)}")
            print(f"Row {r_num} (ht={r_ht}): {cells_info[:4]}")
