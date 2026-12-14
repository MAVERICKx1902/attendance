import json

with open('public/processed_hr_data.json', encoding='utf-8') as f:
    data = json.load(f)

employees = data.get('employees', [])
queries = ['swathi', 'bala', 'anuraj', 'priyadarshini', 'abhishek', 'selva', 'bharath', 'mary']

print(f'Total employees in dataset: {len(employees)}')
for q in queries:
    matches = [e for e in employees if q in str(e.get('emp_name', '')).lower() or q in str(e.get('name', '')).lower()]
    print(f'=== Query: {q} ({len(matches)} matches) ===')
    for m in matches:
        eid = m.get('emp_id') or m.get('id')
        name = m.get('emp_name') or m.get('name')
        dept = m.get('department')
        desig = m.get('designation')
        print(f'  ID: {eid} | Name: {name} | Dept: {dept} | Desig: {desig}')
