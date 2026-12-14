import zipfile

with zipfile.ZipFile('scratch/inspect_err.xlsx') as z:
    s = z.read('xl/worksheets/sheet1.xml').decode('utf-8')
    pos = 3733831
    print("Exact text from pos-200 to pos+200:")
    print(repr(s[pos-200:pos+200]))

    print("\nEnd of sheet1.xml (last 500 chars):")
    print(s[-500:])
