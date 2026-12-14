import zipfile, xml.etree.ElementTree as ET

p = r'd:\A_WORK\excel\OFFICIAL\calculations.xlsx'
with zipfile.ZipFile(p, 'r') as z:
    ns = {'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    sst = ET.fromstring(z.read('xl/sharedStrings.xml'))
    s_list = [t.text if t.text is not None else '' for t in sst.findall('.//main:t', ns)]
    
    s_root = ET.fromstring(z.read('xl/worksheets/sheet3.xml'))
    rows = s_root.findall('main:sheetData/main:row', ns)
    
    companies = {}
    for r in rows[1:]: # skip header
        c_code = r.find("main:c[@r='B" + r.attrib.get('r') + "']", ns)
        c_comp = r.find("main:c[@r='C" + r.attrib.get('r') + "']", ns)
        code = ''
        comp = ''
        if c_code is not None and c_code.find('main:v', ns) is not None:
            val = c_code.find('main:v', ns).text
            code = s_list[int(val)] if c_code.attrib.get('t') == 's' else val
        if c_comp is not None and c_comp.find('main:v', ns) is not None:
            val = c_comp.find('main:v', ns).text
            comp = s_list[int(val)] if c_comp.attrib.get('t') == 's' else val
        companies[comp] = companies.get(comp, 0) + 1

    print('Company distribution in Sheet 3:', companies)
