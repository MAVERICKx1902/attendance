import zipfile

with zipfile.ZipFile('scratch/inspect_err.xlsx') as z:
    s = z.read('xl/worksheets/sheet1.xml').decode('utf-8')
    r_idx = s.find('<row r="1891"')
    r_end = s.find('</row>', r_idx)
    print("Row 1891 content:")
    print(s[r_idx:r_end+6])

    print("\nRow 1892 content:")
    r2_idx = s.find('<row r="1892"')
    r2_end = s.find('</row>', r2_idx)
    print(s[r2_idx:r2_end+6])
