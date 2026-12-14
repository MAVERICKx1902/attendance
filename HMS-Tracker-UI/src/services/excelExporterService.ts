import { getXLSX } from './backendApiService'
import { normalizeEmpId } from '../utils/columnUtils'

export async function exportSummaryToExcel(leaveSummary: any[] = [], monthStr = '2026-08', targetFileName = `Attendance_Summary_${monthStr}.xlsx`) {
  const XLSX = await getXLSX()
  const wb = XLSX.utils.book_new()

  const headers = [
    'Emp ID', 'Employee Name', 'Department', 'DOJ',
    'Present Days', 'PL Used', 'CL Used', 'SL Used', 'LOP', 'Total Pay Days',
    'Balance PL', 'Balance CL', 'Balance SL'
  ]

  const aoa: any[][] = [headers]

  leaveSummary.forEach(emp => {
    aoa.push([
      emp.emp_id,
      emp.emp_name,
      emp.department || 'N/A',
      emp.doj || '-',
      emp.present_days || 0,
      emp.pl_used || 0,
      emp.cl_used || 0,
      emp.sl_used || 0,
      emp.lop || 0,
      emp.total_pay_days || 0,
      emp.pl_bal ?? 12,
      emp.cl_bal ?? 6,
      emp.sl_bal ?? 6
    ])
  })

  const sheet = XLSX.utils.aoa_to_sheet(aoa)
  XLSX.utils.book_append_sheet(wb, sheet, 'Leave Summary')
  XLSX.writeFile(wb, targetFileName)
}

export async function exportToExcel(data: any, config: any = {}, targetFileName = 'Attendance_Export.xlsx') {
  if (!data) return
  const XLSX = await getXLSX()

  const wb = XLSX.utils.book_new()

  const dateCols: string[] = data.allDates || []
  const totalCols = 45 // Fixed 45 columns (Columns A through AS)

  const matrixAoa: any[][] = []

  // Row 1: Spacing row
  matrixAoa.push(new Array(totalCols).fill(null))

  // Row 2: Company Name Banner
  const r2 = new Array(totalCols).fill(null)
  r2[0] = config.company_name || 'Plot 182'
  matrixAoa.push(r2)

  // Row 3: Report Title Banner
  const r3 = new Array(totalCols).fill(null)
  r3[0] = 'Monthly Basic Attendance Report'
  matrixAoa.push(r3)

  // Row 4: Date Range Banner
  const r4 = new Array(totalCols).fill(null)
  if (dateCols.length > 0) {
    const formatD = (ds: any) => {
      const d = new Date(ds)
      return `${String(d.getDate()).padStart(2, '0')}-${d.toLocaleString('default', { month: 'short' })}-${d.getFullYear()}`
    }
    r4[0] = `${formatD(dateCols[0])} to ${formatD(dateCols[dateCols.length - 1])}`
  }
  matrixAoa.push(r4)

  // Row 5: Dates Header (31 date slots in cols 4 to 34) & Summary Headers (cols 35 to 45)
  const r5 = new Array(totalCols).fill('')
  for (let i = 0; i < 31; i++) {
    if (i < dateCols.length) {
      const d = new Date(dateCols[i])
      r5[3 + i] = `${String(d.getDate()).padStart(2, '0')}-${d.toLocaleString('default', { month: 'short' })}`
    } else {
      r5[3 + i] = ''
    }
  }
  const summaryHeaders = ['P', 'A', 'LOP', 'CL', 'PL', 'SL', 'COFF', 'H', 'HP', 'WO', 'WOP']
  summaryHeaders.forEach((h, i) => { r5[34 + i] = h })
  matrixAoa.push(r5)

  // Row 6: Column Headers (No, Code, Emp Name, 1-Sat... in 31 date slots)
  const r6 = new Array(totalCols).fill('')
  r6[0] = 'No'; r6[1] = 'Code'; r6[2] = 'Emp Name'
  for (let i = 0; i < 31; i++) {
    if (i < dateCols.length) {
      const d = new Date(dateCols[i])
      r6[3 + i] = `${d.getDate()}-${d.toLocaleString('default', { weekday: 'short' })}`
    } else {
      r6[3 + i] = ''
    }
  }
  matrixAoa.push(r6)

  // Data rows
  if (data.matrix) {
    data.matrix.forEach((row: any, idx: number) => {
      const dr = new Array(totalCols).fill('')
      dr[0] = idx + 1
      dr[1] = row.emp_id
      dr[2] = row.emp_name

      const rowDays: string[] = []
      for (let i = 0; i < 31; i++) {
        if (i < dateCols.length) {
          const val = row[dateCols[i]] || 'A'
          dr[3 + i] = val
          rowDays.push(val)
        } else {
          dr[3 + i] = ''
          rowDays.push('')
        }
      }

      // Accurate summary calculation
      let p = 0, a = 0, lop = 0, cl = 0, pl = 0, sl = 0, coff = 0, h = 0, hp = 0, wo = 0, wop = 0
      rowDays.forEach(st => {
        if (!st) return
        const s = String(st).trim()
        if (s === 'P' || s === 'Present' || s === 'P(OD)') p += 1.0
        else if (s === '¾P' || s === '3/4P') { p += 0.75; a += 0.25 }
        else if (s === '½P' || s === '1/2P') { p += 0.5; a += 0.5 }
        else if (s.includes('½P(LOP)') || s.includes('1/2P(LOP)')) { p += 0.5; a += 0.5 }
        else if (s.includes('½P(L)(CL)') || s.includes('1/2P(L)(CL)') || s.includes('½P(CL)')) { p += 0.5; cl += 0.5 }
        else if (s.includes('½P(L)(PL)') || s.includes('1/2P(L)(PL)') || s.includes('½P(PL)')) { p += 0.5; pl += 0.5 }
        else if (s.includes('½P(L)(SL)') || s.includes('1/2P(L)(SL)') || s.includes('½P(SL)')) { p += 0.5; sl += 0.5 }
        else if (s === 'L(CL)' || s === 'CL') cl += 1.0
        else if (s === 'L(PL)' || s === 'PL') pl += 1.0
        else if (s === 'L(SL)' || s === 'SL') sl += 1.0
        else if (s === 'L(COFF)' || s === 'COFF') coff += 1.0
        else if (s === 'LOP') lop += 1.0
        else if (s === 'WO' || s === 'On WeeklyOff') wo += 1.0
        else if (s === 'WOA') a += 1.0
        else if (s === 'HO' || s === 'H' || s === 'HL' || s === 'Holiday') h += 1.0
        else if (s === 'HOA') a += 1.0
        else if (s === 'A' || s === 'Absent') a += 1.0
        else if (s === 'HP') hp += 1.0
        else if (s === 'WOP') wop += 1.0
      })

      const fmt = (v: number) => Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100)
      const sums = [fmt(p), fmt(a), fmt(lop), fmt(cl), fmt(pl), fmt(sl), fmt(coff), fmt(h), fmt(hp), fmt(wo), fmt(wop)]
      sums.forEach((sVal, sIdx) => {
        dr[34 + sIdx] = sVal
      })

      matrixAoa.push(dr)
    })
  }

  const dailyLogHeaders = ['Attendance Date', 'Employee Code', 'Employee Name', 'Department', 'Designation', 'DOJ', 'Shift Code', 'Begin Time', 'End Time', 'In Time', 'Out Time', 'Duration', 'LateBy', 'EarlyBy', 'LeaveType', 'Leave Status', 'Att Status', 'Status Code', 'TotalDuration', 'Punch Records', 'Location', 'Unnamed: 21']
  const dailyAoa: any[][] = [dailyLogHeaders]
  if (data.daily) {
    data.daily.forEach((row: any) => {
      dailyAoa.push([
        row.date, row.emp_id, row.emp_name, row.department || 'General', '', '', 'NS', '00:00:00', '00:00:00',
        row.first_punch || '00:00:00', row.last_punch || '00:00:00', row.durationStr || '0hrs 0min', 0, 0, '',
        row.status === 'A' ? 'Absent' : (row.status === 'WO' ? 'WeekOff' : 'Present'),
        row.status, '', row.durationMins || 0, '', 'Unit 1', ''
      ])
    })
  }

  const lsHeaders = ['Employee Name', 'Employee Code', 'Company', 'Department', 'RHO-Balance', 'COFF-Balance', 'CL-Balance', 'PL-Balance', 'SL-Balance', 'AE-COFF-Balance', 'LOP-Balance']
  const lsAoa: any[][] = [lsHeaders]
  if (data.summary) {
    data.summary.forEach((row: any) => {
      const balances = (data.leaveBalances && data.leaveBalances[normalizeEmpId(row.emp_id)]) || {}
      lsAoa.push([
        row.emp_name,
        row.emp_id,
        balances.company || config.company_name || 'Plot 21 & 22',
        balances.department || row.department || '',
        balances.rho || 0,
        balances.coff || 0,
        balances.cl || 0,
        balances.pl || 0,
        balances.sl || 0,
        balances.ae_coff || 0,
        balances.lop || 0
      ])
    })
  }

  const ffuHeaders = ['Employee Code', 'Employee Name', 'Shift', 'Punch Date', 'In Time', 'Out Time', 'Duration', 'Status', 'Late Min', 'Early Min']
  const ffuAoa: any[][] = [ffuHeaders]
  if (data.daily) {
    data.daily.forEach((row: any) => {
      ffuAoa.push([
        row.emp_id, row.emp_name, 'General', row.date,
        row.first_punch || '00:00:00', row.last_punch || '00:00:00',
        row.durationMins || 0, row.status, 0, 0
      ])
    })
  }

  const lrHeaders = ['Unnamed: 0', 'Unnamed: 1', 'Unnamed: 2']
  const lrAoa: any[][] = [
    lrHeaders,
    [null, 'Leave allotment /month for an employee', null],
    [null, 'CL', '3 days'],
    [null, 'PL', 'Less than or equal to 10 days, Max 5 days can be granted. More than 10 days then half of PL can be given.'],
    [null, 'SL', 'Strictly for sick leaves only (Max 3 days)'],
    [null, 'Special leave', 'Maximum can be considered based on the leave balance (case to case)']
  ]

  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(matrixAoa), "Monthly_BasicReportForEmployee")
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dailyAoa), "Attendance Export logs")
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(lsAoa), "Leave Summary")
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ffuAoa), "File format to upload")
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(lrAoa), "Leave rules")

  XLSX.writeFile(wb, targetFileName)
}
