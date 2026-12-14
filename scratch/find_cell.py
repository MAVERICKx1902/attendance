import zipfile

bad_path = r'd:\attendance\attendance - Copy\attendance\attendance\backend\api\Calculations_2026_08.xlsx'

with zipfile.ZipFile(bad_path, 'r') as z:
    xml = z.read('xl/worksheets/sheet1.xml').decode('utf-8')

pos = 3733831 - 1 # 0-indexed
print(f'Length of xml: {len(xml)}')
print(f'Character at {pos}: {repr(xml[pos])}')

# Let us find the cell or tag surrounding this position
start_tag = xml.rfind('<c ', 0, pos)
end_tag = xml.find('</c>', pos) + 4
print('Surrounding cell XML:')
print(xml[start_tag:end_tag])

# Let us find the row containing this
start_row = xml.rfind('<row ', 0, pos)
end_row = xml.find('</row>', pos) + 6
print('\nSurrounding row XML:')
print(xml[start_row:end_row])
