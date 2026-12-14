import zipfile
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta

xlsx_path = r'D:\A_WORK\excel\OFFICIAL\Latest_Employee_Dump_18-09-26.xlsx'

# Excel epoch is 1899-12-30 (due to 1900 leap year bug)
excel_epoch = datetime(1899, 12, 30)

def excel_to_date(val):
    try:
        return (excel_epoch + timedelta(days=float(val))).date()
    except:
        return None

with zipfile.ZipFile(xlsx_path, 'r') as z:
    with z.open('xl/worksheets/sheet2.xml') as f:
        # Use iterparse to stream through elements
        min_date = None
        max_date = None
        count = 0
        sept_18_count = 0
        date_counts = {}
        
        for event, elem in ET.iterparse(f, events=('end',)):
            if elem.tag.endswith('row'):
                row_num = elem.attrib.get('r')
                if row_num == '1':
                    elem.clear()
                    continue
                # find cell with r="B{row_num}"
                for c in elem:
                    if c.attrib.get('r', '').startswith('B'):
                        v = c.find('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}v')
                        if v is not None and v.text:
                            d = excel_to_date(v.text)
                            if d:
                                count += 1
                                if min_date is None or d < min_date: min_date = d
                                if max_date is None or d > max_date: max_date = d
                                if d.year == 2026 and d.month == 9:
                                    date_counts[str(d)] = date_counts.get(str(d), 0) + 1
                        break
                elem.clear()

print(f"Total rows parsed: {count}")
print(f"Min date: {min_date}, Max date: {max_date}")
print("September 2026 dates:")
for d in sorted(date_counts.keys()):
    print(f"  {d}: {date_counts[d]} logs")
