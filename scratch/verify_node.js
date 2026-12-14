const fs = require('fs')
const XLSX = require('d:/attendance/attendance/frontend/node_modules/xlsx')

const wb = XLSX.readFile('docs/resources/HR Database copy.xlsx', { sheets: ['Departments', 'Designations', 'Employees', 'AttendanceLogs'] })

const deptSheet = wb.Sheets['Departments']
const desigSheet = wb.Sheets['Designations']
const empSheet = wb.Sheets['Employees']
const attSheet = wb.Sheets['AttendanceLogs']

const deptRows = XLSX.utils.sheet_to_json(deptSheet, { defval: '' })
const desigRows = XLSX.utils.sheet_to_json(desigSheet, { defval: '' })
const empRows = XLSX.utils.sheet_to_json(empSheet, { defval: '' })

const deptMap = {}
deptRows.forEach(d => {
  if (d.DepartmentId) deptMap[String(d.DepartmentId)] = String(d.DepartmentFName || d.DepartmentName || '')
})

const desigMap = {}
desigRows.forEach(d => {
  if (d.DesignationId) desigMap[String(d.DesignationId)] = String(d.DesignationsName || d.DesignationName || '')
})

console.log('--- Department Mapping ---')
console.log('Dept 62 ->', deptMap['62'])
console.log('Dept 66 ->', deptMap['66'])

console.log('\n--- Employee Info for 1009 & 1011 ---')
const e1009 = empRows.filter(e => String(e.EmployeeCode) === '1009' || String(e.EmployeeId) === '1009')
const e1011 = empRows.filter(e => String(e.EmployeeCode) === '1011' || String(e.EmployeeId) === '1011')

e1009.forEach(e => console.log('1009:', e.EmployeeCode, e.EmployeeId, e.EmployeeName, 'DeptId:', e.DepartmentId, '->', deptMap[String(e.DepartmentId)], 'DOJ:', e.DOJ))
e1011.forEach(e => console.log('1011:', e.EmployeeCode, e.EmployeeId, e.EmployeeName, 'DeptId:', e.DepartmentId, '->', deptMap[String(e.DepartmentId)], 'DOJ:', e.DOJ))

function resolveDisplayStatusFromDetailedCode(detailedCode) {
  const code = String(detailedCode || '').trim()
  if (!code) return 'A'

  if (code === 'WO' || code === 'WOA') return 'WO'
  if (code === 'HO' || code === 'HOA') return 'H'

  if (code === 'L(CL)' || code === 'ALD(CL)') return 'CL'
  if (code === 'L(PL)' || code === 'ALD(PL)') return 'PL'
  if (code === 'L(SL)' || code === 'ALD(SL)') return 'SL'

  if (code.includes('¾') || code.includes('3/4') || code.includes('¼')) {
    return '3/4P'
  }
  if (code.includes('½') || code.includes('1/2') || code.startsWith('½P') || code.startsWith('½PLD')) {
    return '1/2P'
  }

  if (code === 'P') return 'P'
  if (code === 'A' || code === 'ALD') return 'A'

  return 'A'
}

console.log('\n--- Attendance Verification for HEMANT JENA (1009 / EmpId 1646) in July 2026 ---')
const attRows = XLSX.utils.sheet_to_json(attSheet, { defval: '', raw: false })
const hemantRows = attRows.filter(r => String(r.EmployeeId) === '1646' || String(r.EmployeeId) === '1009')

const targetDates = ['2026-07-07', '2026-07-14', '2026-07-20', '2026-07-27', '2026-07-28']
targetDates.forEach(td => {
  const match = hemantRows.find(r => String(r.AttendanceDate).startsWith(td))
  if (match) {
    const raw = match.DetailedStatusCode || match.StatusCode || match.Status
    const mapped = resolveDisplayStatusFromDetailedCode(raw)
    console.log(`Date: ${td} | Raw DetailedStatusCode: '${raw}' => Mapped Status: '${mapped}' | In: ${match.InTime || '—'} | Out: ${match.OutTime || '—'}`)
  } else {
    console.log(`Date: ${td} | No log found`)
  }
})
