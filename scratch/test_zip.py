import zipfile

bad_path = r'd:\attendance\attendance - Copy\attendance\attendance\backend\api\Calculations_2026_08.xlsx'

with zipfile.ZipFile(bad_path, 'r') as z:
    # Test zip CRC
    test_res = z.testzip()
    print('zip testzip result (None means all CRCs match):', test_res)

    for info in z.infolist():
        print(f'{info.filename:30} size={info.file_size} compress_size={info.compress_size} crc={info.CRC}')
