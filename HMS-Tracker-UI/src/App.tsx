// @ts-nocheck
import { parseFullHRDatabase } from './utils/fullHRParser';
import { resolveAttendanceStatus } from './utils/attendanceLogic';
import { resolveDepartmentName, formatDepartmentLabel, sortDepartments } from './utils/departmentMaster';
import { useAttendanceStore } from './store/AttendanceStore';
import { MonthNavigator } from './components/shared/MonthNavigator';
import { LegacyMatrix } from './components/attendance/LegacyMatrix';
import { DayNightSwitch } from './components/shared/DayNightSwitch';
import { MinimalBottomLoader } from './components/shared/MinimalBottomLoader';
import { ModernLiquidLoginForm } from './components/shared/ModernLiquidLoginForm';
import LeaveSummaryTable from './components/attendance/LeaveSummaryTable';
import LeaveDetailsTable from './components/attendance/LeaveDetailsTable';
import { UserProfileModal } from './components/profile/UserProfileModal';
import { ResignedEmployeesTable } from './components/employees/ResignedEmployeesTable';
import { AdvancedTrackingDrawer } from './components/shared/AdvancedTrackingDrawer';
import { LeaveApprovalsView } from './components/attendance/LeaveApprovalsView';
import { LeaveNotificationBell } from './components/shared/LeaveNotificationBell';
import { getPendingLeaveCount } from './utils/leaveRequestStore';
import { AdvanceLeaveTrackerView } from './components/attendance/AdvanceLeaveTrackerView';
import { LiquidPrismNav } from './components/navigation/LiquidPrismNav';
import { CalculationsExportView } from './components/attendance/CalculationsExportView';
import { LiquidMetalButton } from './components/shared/LiquidMetalButton';
import { SalaryCalculatorBubble } from './components/employee/SalaryCalculatorBubble';
import {
  AttendanceDayInput,
  cycleAttendanceStatus,
  getSimulatedHoursForStatus,
  parsePunchDurationHours,
} from './utils/salaryCalculator';
import {
  UserRole,
  USER_PERMISSIONS_MATRIX,
  USER_METADATA_REGISTRY,
  authenticateUser,
  SecurityGates,
  hasRole,
  hasAnyRole
} from './config/security';
import React, { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
let xlsxModulePromise = null
const getXLSX = async () => {
  if (!xlsxModulePromise) {
    xlsxModulePromise = import('xlsx')
  }
  return await xlsxModulePromise
}
import {
  Upload, FileSpreadsheet, Sparkles, Building2, Calendar, Clock,
  Settings2, Download, CheckCircle2, AlertCircle, Users, Timer,
  BarChart3, FileCheck, Wand2, Layers, Cpu, Smartphone, Monitor,
  Zap, Shield, Eye, EyeOff, Save, Trash2, Plus, X, FileCode2, FolderDown,
  Folder, FileJson, Code2, Play, FolderOpen, HardDrive, Filter, Search,
  SlidersHorizontal, Check, RefreshCw, PieChart, Activity, User, HeartPulse,
  Briefcase, CheckCircle, ChevronRight, ChevronDown, Edit3, Award, ClipboardList, ClipboardCheck, PlusCircle,
  Info, ArrowDownRight, ArrowUpRight, Layers3, Lock, Unlock, LogOut, LayoutGrid, Menu,
  Mail, LogIn, Key, UserMinus, RotateCcw
} from 'lucide-react'

// --- Column Mapping Alias Heuristics ---
const COLUMN_ALIASES = {
  emp_id: ['emp id', 'employee id', 'employee code', 'emp code', 'id', 'code', 'staff id', 'card no', 'enroll', 'user id', 'emp_no'],
  emp_name: ['emp name', 'employee name', 'name', 'staff name', 'employee', 'person', 'emp_name', 'emplname'],
  date: ['date', 'punch date', 'attendance date', 'day', 'log date', 'work date', 'start date', 'end date'],
  time: ['time', 'punch time', 'log time', 'in time', 'out time', 'check time'],
  datetime: ['datetime', 'date time', 'punch datetime', 'timestamp', 'log time', 'date_time'],
  department: ['department', 'dept', 'division', 'team', 'sec', 'section']
}

function autoDetectColumns(cols) {
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '')
  const detected = {}

  Object.entries(COLUMN_ALIASES).forEach(([logical, aliases]) => {
    for (let alias of aliases) {
      const na = norm(alias)
      for (let c of cols) {
        const nc = norm(c)
        if (nc === na || nc.includes(na) || na.includes(nc)) {
          if (!detected[logical]) {
            detected[logical] = c
            break
          }
        }
      }
      if (detected[logical]) break
    }
  })

  if (!detected.emp_id && cols.length > 0) detected.emp_id = cols[0]
  if (!detected.emp_name && cols.length > 1) detected.emp_name = cols[1]

  return detected
}

function getLocalDateString(year, month1Indexed, day) {
  const yyyy = String(year)
  const mm = String(month1Indexed).padStart(2, '0')
  const dd = String(day).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function formatDateDMY(dateStr) {
  if (!dateStr || !dateStr.includes('-')) return dateStr
  const parts = dateStr.split('-')
  if (parts[0].length === 4) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`
  }
  return dateStr
}

function getFullMonthDates(monthStr) {
  let y = 2026, m = 8
  if (monthStr && monthStr.includes('-')) {
    const parts = monthStr.split('-')
    y = parseInt(parts[0], 10) || 2026
    m = parseInt(parts[1], 10) || 8
  }
  const daysInMonth = new Date(y, m, 0).getDate()
  const dates = []
  for (let d = 1; d <= daysInMonth; d++) {
    dates.push(getLocalDateString(y, m, d))
  }
  return dates
}

export const KNOWN_HOLIDAYS_2026: Record<string, string> = {
  '2026-01-15': 'Makara Sankranti',
  '2026-01-26': 'Republic Day',
  '2026-03-19': 'Chandramana Ugadi',
  '2026-05-01': 'May Day',
  '2026-08-15': 'Independence Day',
  '2026-09-14': 'Varasiddhi Vinayaka Vrata',
  '2026-10-02': 'Gandhi Jayanthi',
  '2026-10-17': 'Ayudha Pooja',
  '2026-11-01': 'Kannada Rajyothsava',
  '2026-11-09': 'Deepavali'
};

function round2(val) {
  return Math.round((val || 0) * 100) / 100
}

function parseFlexibleDate(val, timeVal = null) {
  if (val === null || val === undefined || val === '') return null
  if (val instanceof Date && !isNaN(val)) return val

  if (typeof val === 'number' || (!isNaN(val) && !String(val).includes('-') && !String(val).includes('/') && !String(val).includes(':'))) {
    const num = Number(val)
    if (num > 10000 && num < 90000) {
      const dateObj = new Date(Math.round((num - 25569) * 86400 * 1000))
      if (!isNaN(dateObj)) return dateObj
    }
  }

  const str = String(val).trim()
  if (!str) return null

  let fullStr = str
  if (timeVal && String(timeVal).trim()) {
    fullStr = `${str} ${String(timeVal).trim()}`
  }

  let parsed = new Date(fullStr)
  if (!isNaN(parsed) && parsed.getFullYear() > 2000 && parsed.getFullYear() < 2100) {
    return parsed
  }

  const dmY = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/)
  if (dmY) {
    const day = parseInt(dmY[1], 10)
    const month = parseInt(dmY[2], 10) - 1
    let year = parseInt(dmY[3], 10)
    if (year < 100) year += 2000
    const h = parseInt(dmY[4] || 0, 10)
    const m = parseInt(dmY[5] || 0, 10)
    const s = parseInt(dmY[6] || 0, 10)
    parsed = new Date(year, month, day, h, m, s)
    if (!isNaN(parsed)) return parsed
  }

  const Ymd = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/)
  if (Ymd) {
    const year = parseInt(Ymd[1], 10)
    const month = parseInt(Ymd[2], 10) - 1
    const day = parseInt(Ymd[3], 10)
    const h = parseInt(Ymd[4] || 0, 10)
    const m = parseInt(Ymd[5] || 0, 10)
    const s = parseInt(Ymd[6] || 0, 10)
    parsed = new Date(year, month, day, h, m, s)
    if (!isNaN(parsed)) return parsed
  }

  return new Date()
}

// --- SEQUENTIAL PRIORITY LEAVE DEDUCTION ALGORITHM: PL -> CL -> SL -> LWP ---
function computeSequentialLeaveDeduction(absentCount, halfCount, explicitPL = 0, explicitCL = 0, explicitSL = 0, plTotal = 12, clTotal = 10, slTotal = 8) {
  // Calculate unassigned absences (1.0 for full day A, 0.5 for half day HD)
  const unassignedAbsenceTotal = absentCount * 1.0 + halfCount * 0.5

  // Remaining capacity in each leave bucket after explicit allocations
  let plAvail = Math.max(plTotal - explicitPL, 0)
  let clAvail = Math.max(clTotal - explicitCL, 0)
  let slAvail = Math.max(slTotal - explicitSL, 0)

  // 1st Priority: Deduct from PL (Privilege Leave) first
  let plAuto = Math.min(unassignedAbsenceTotal, plAvail)
  let rem1 = unassignedAbsenceTotal - plAuto

  // 2nd Priority: Deduct remaining from CL (Casual Leave) second
  let clAuto = Math.min(rem1, clAvail)
  let rem2 = rem1 - clAuto

  // 3rd Priority: Deduct remaining from SL (Sick Leave) third
  let slAuto = Math.min(rem2, slAvail)
  let lwpAuto = rem2 - slAuto // Remaining unpaid leave (LWP)

  const plUsed = round2(explicitPL + plAuto)
  const clUsed = round2(explicitCL + clAuto)
  const slUsed = round2(explicitSL + slAuto)
  const lwpUsed = round2(lwpAuto)

  return {
    plTotal, clTotal, slTotal,
    plUsed, clUsed, slUsed, lwpUsed,
    plRemaining: round2(Math.max(plTotal - plUsed, 0)),
    clRemaining: round2(Math.max(clTotal - clUsed, 0)),
    slRemaining: round2(Math.max(slTotal - slUsed, 0)),
    unassignedAbsenceTotal: round2(unassignedAbsenceTotal),
    plAutoDeduct: round2(plAuto),
    clAutoDeduct: round2(clAuto),
    slAutoDeduct: round2(slAuto)
  }
}

// Generate Leave Details records matching user screenshot (emp id, emplname, leave value, leave type, start date, end date)
function buildLeaveDetailsList(matrix, allDates, leaveBalances = {}) {
  const leaveDetails = []
  matrix.forEach((row: any) => {
    let empExplicitPL = 0, empExplicitCL = 0, empExplicitSL = 0
    let absentDates = []
    let halfDates = []

    allDates.forEach(dateStr => {
      const val = String(row[dateStr] || '').toUpperCase()
      const dmyDate = formatDateDMY(dateStr)

      if (val === 'PL' || val === 'PAID LEAVE') {
        empExplicitPL += 1
        leaveDetails.push({
          'emp id': row.emp_id,
          'emplname': row.emp_name,
          'leave value': 1,
          'leave type': 'PL',
          'start date': dmyDate,
          'end date': dmyDate,
          'department': row.department || 'General',
          isExplicit: true
        })
      } else if (val === 'CL' || val === 'CASUAL LEAVE') {
        empExplicitCL += 1
        leaveDetails.push({
          'emp id': row.emp_id,
          'emplname': row.emp_name,
          'leave value': 1,
          'leave type': 'CL',
          'start date': dmyDate,
          'end date': dmyDate,
          'department': row.department || 'General',
          isExplicit: true
        })
      } else if (val === 'SL' || val === 'SICK LEAVE') {
        empExplicitSL += 1
        leaveDetails.push({
          'emp id': row.emp_id,
          'emplname': row.emp_name,
          'leave value': 1,
          'leave type': 'SL',
          'start date': dmyDate,
          'end date': dmyDate,
          'department': row.department || 'General',
          isExplicit: true
        })
      } else if (val.includes('1/2') || val === 'HD' || val === 'HALF') {
        halfDates.push(dmyDate)
      } else if (val === 'A' || val === 'ABSENT' || val.includes('(LOP)') || (val.startsWith('A') && val.length < 3)) {
        absentDates.push(dmyDate)
      }
    })

    // Automatically generate leave deduction records for absent & half days in order PL -> CL -> SL
    const empBalances = leaveBalances[normalizeEmpId(row.emp_id)] || {}
    let plCap = Math.max((empBalances.pl !== undefined ? empBalances.pl : 12) - empExplicitPL, 0)
    let clCap = Math.max((empBalances.cl !== undefined ? empBalances.cl : 10) - empExplicitCL, 0)
    let slCap = Math.max((empBalances.sl !== undefined ? empBalances.sl : 8) - empExplicitSL, 0)

    const allAbsenceItems = [
      ...absentDates.map((d: any) => ({ date: d, value: 1.0 })),
      ...halfDates.map((d: any) => ({ date: d, value: 0.5 }))
    ]

    allAbsenceItems.forEach(item => {
      let valNeeded = item.value
      let allocatedType = 'A'

      if (plCap >= valNeeded) {
        allocatedType = 'PL'
        plCap -= valNeeded
      } else if (clCap >= valNeeded) {
        allocatedType = 'CL'
        clCap -= valNeeded
      } else if (slCap >= valNeeded) {
        allocatedType = 'SL'
        slCap -= valNeeded
      } else {
        allocatedType = 'LWP'
      }

      if (allocatedType !== 'A' && allocatedType !== 'LWP') {
        leaveDetails.push({
          'emp id': row.emp_id,
          'emplname': row.emp_name,
          'leave value': item.value,
          'leave type': allocatedType,
          'start date': item.date,
          'end date': item.date,
          'department': row.department || 'General',
          isAuto: true
        })
      }
    })
  })
  return leaveDetails
}

// --- Monthly Basic Report Format Detection & Parser ---
// Handles files like calculations.xlsx with header on row 5, data from row 7
const MONTH_ABBR = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12
}

function parseDateHeader(s, yearHint) {
  if (!s) return null
  const str = String(s).trim()
  // '01-Aug' or '01-Aug-2026'
  const m1 = str.match(/^(\d{1,2})[-/]([A-Za-z]{3})(?:[-/](\d{2,4}))?$/)
  if (m1) {
    const day = parseInt(m1[1], 10)
    const mon = MONTH_ABBR[m1[2].toLowerCase()]
    let yr = m1[3] ? parseInt(m1[3], 10) : (yearHint || new Date().getFullYear())
    if (yr < 100) yr += 2000
    if (mon && day >= 1 && day <= 31) return new Date(yr, mon - 1, day)
  }
  // ISO 2026-08-01
  const m2 = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/)
  if (m2) return new Date(parseInt(m2[1]), parseInt(m2[2]) - 1, parseInt(m2[3]))
  return null
}

function normalizeEmpId(id) {
  if (id === null || id === undefined) return ''
  const s = String(id).trim()
  return s.replace(/^0+/, '').split('.')[0]
}

function parseLeaveSummary(XLSX, wb) {
  const sheetName = wb.SheetNames.find((n: any) => n.toLowerCase().replace(/[^a-z]/g, '').includes('leavesummary'))
  if (!sheetName) return null

  const sheet = wb.Sheets[sheetName]
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null })
  if (!rows || rows.length === 0) return null

  let headerRowIdx = -1
  for (let ri = 0; ri < Math.min(100, rows.length); ri++) {
    const r = rows[ri] || []
    const hasCode = r.some(v => {
      const s = String(v).toLowerCase()
      return s.includes('code') || s.includes('id') || s.includes('emp')
    })
    if (hasCode) {
      headerRowIdx = ri
      break
    }
  }

  if (headerRowIdx === -1) return null

  const headerRow = rows[headerRowIdx]
  const cols = {}
  for (let ci = 0; ci < headerRow.length; ci++) {
    const val = String(headerRow[ci] || '').toLowerCase().replace(/[^a-z0-9]/g, '')
    if (val.includes('code') || val.includes('id') || val.includes('empcode') || val.includes('empid')) {
      if (cols.empCode === undefined && !val.includes('name')) cols.empCode = ci
    }
    if (val.includes('company')) cols.company = ci
    if (val.includes('dept') || val.includes('department')) cols.department = ci
    if (val.includes('rho')) cols.rho = ci
    if (val.includes('aecoff')) cols.ae_coff = ci
    else if (val.includes('coff')) cols.coff = ci
    if (val.includes('lop')) cols.lop = ci
    if (val.includes('pl-balance') || val.includes('privilege') || val.includes('earned')) cols.pl = ci
    if (val.includes('cl-balance') || val.includes('casual')) cols.cl = ci
    if (val.includes('sl-balance') || val.includes('sick') || val.includes('medical')) cols.sl = ci
  }

  if (cols.empCode === undefined) cols.empCode = 1
  if (cols.pl === undefined) cols.pl = 7
  if (cols.cl === undefined) cols.cl = 6
  if (cols.sl === undefined) cols.sl = 8

  const balances = {}
  for (let ri = headerRowIdx + 1; ri < rows.length; ri++) {
    const r = rows[ri] || []
    const empCode = r[cols.empCode]
    if (empCode === null || empCode === undefined || String(empCode).trim() === '') continue
    const empCodeStr = normalizeEmpId(empCode)

    balances[empCodeStr] = {
      pl: parseFloat(r[cols.pl]) || 0,
      cl: parseFloat(r[cols.cl]) || 0,
      sl: parseFloat(r[cols.sl]) || 0,
      rho: parseFloat(r[cols.rho]) || 0,
      coff: parseFloat(r[cols.coff]) || 0,
      ae_coff: parseFloat(r[cols.ae_coff]) || 0,
      lop: parseFloat(r[cols.lop]) || 0,
      company: r[cols.company] || '',
      department: r[cols.department] || ''
    }
  }

  return balances
}

// Returns null if not a monthly-basic format, or a normalized rawData array + metadata
function tryParseMonthlyBasicSheet(XLSX, wb, sheetName) {
  const sheet = wb.Sheets[sheetName]
  if (!sheet) return null

  // Read raw without any header so we get 0-indexed rows as arrays
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null, raw: true })
  if (!rows || rows.length < 7) return null

  // Find the header row: first row with 4+ date-like values (e.g. '01-Aug')
  const DATE_RE = /^\d{1,2}[-/][A-Za-z]{3}([-/]\d{2,4})?$/
  let headerRowIdx = -1
  for (let ri = 0; ri < Math.min(10, rows.length); ri++) {
    const row = rows[ri] || []
    const dateCnt = row.filter(v => v && DATE_RE.test(String(v).trim())).length
    if (dateCnt >= 4) { headerRowIdx = ri; break }
  }
  if (headerRowIdx === -1) return null

  // Determine first date column index
  const headerRow = rows[headerRowIdx] || []
  const SUMMARY_LABELS = new Set(['P', 'A', 'LOP', 'CL', 'PL', 'SL', 'COFF', 'H', 'HP', 'WO', 'WOP'])
  let firstDateColIdx = -1
  const dateColMap = [] // [{colIdx, dateStr}]
  const yearHint = new Date().getFullYear()

  for (let ci = 0; ci < headerRow.length; ci++) {
    const v = headerRow[ci]
    if (!v) continue
    const vs = String(v).trim()
    if (SUMMARY_LABELS.has(vs.toUpperCase())) break  // reached summary section
    const dt = parseDateHeader(vs, yearHint)
    if (dt) {
      if (firstDateColIdx === -1) firstDateColIdx = ci
      const yyyy = dt.getFullYear()
      const mm = String(dt.getMonth() + 1).padStart(2, '0')
      const dd = String(dt.getDate()).padStart(2, '0')
      dateColMap.push({ colIdx: ci, dateStr: `${yyyy}-${mm}-${dd}`, dt })
    }
  }
  if (dateColMap.length < 4) return null

  // Determine column positions
  // In calculations.xlsx: col0=serial, col1=EmpCode, col2=EmpName, col3+=dates
  // firstDateColIdx tells us where dates start; emp cols are just before
  const empCodeColIdx = firstDateColIdx >= 2 ? firstDateColIdx - 2 : 0
  const empNameColIdx = firstDateColIdx >= 1 ? firstDateColIdx - 1 : 1

  // Data starts 2 rows after header row (skip day-label row)
  const dataStartRowIdx = headerRowIdx + 2

  const normalizeStatus = (raw) => {
    if (!raw) return ''
    const parts = String(raw)
      .split(/[\r\n]+/)
      .map(part => {
        let p = part.trim();
        const upperP = p.toUpperCase();
        if (upperP.includes('1/2P') || upperP.includes('½P')) {
          return '1/2P';
        }
        if (upperP.includes('3/4P') || upperP.includes('¾P')) {
          return '3/4P';
        }

        while (p.length > 0 && p.charCodeAt(0) > 127) {
          p = p.slice(1);
        }
        return p.toUpperCase().trim();
      })
      .filter(Boolean);

    if (parts.length === 0) return ''

    const hasMatch = (checker) => parts.some(p => checker(p))

    // 1. Half-day leave or Half-day attendance (priority 1)
    if (hasMatch(p => p === '1/2P' || p.includes('P(L)') || p.includes('HD') || p.includes('HALF') || p.includes('L)(C') || p.includes('L)'))) {
      return '1/2P'
    }

    // 1b. Three-quarter day attendance
    if (hasMatch(p => p === '3/4P')) {
      return '3/4P'
    }

    // 2. Explicit Leaves: PL, CL, SL (priority 2)
    if (hasMatch(p => p === 'PL' || p === 'L(PL)' || p.includes('PAIDLEAVE') || p.includes('PAID LEAVE'))) return 'PL'
    if (hasMatch(p => p === 'CL' || p === 'L(CL)' || p.includes('CASUALLEAVE') || p.includes('CASUAL LEAVE'))) return 'CL'
    if (hasMatch(p => p === 'SL' || p === 'L(SL)' || p.includes('SICKLEAVE') || p.includes('SICK LEAVE'))) return 'SL'

    // 3. Present / On duty (priority 3)
    if (hasMatch(p => p === 'P' || p === '1' || p === 'PRESENT' || p === 'P(OD)' || p === 'OD' || p.startsWith('P'))) return 'P'

    // 4. Weekoff / Holiday (priority 4)
    if (hasMatch(p => p === 'WO' || p === 'WEEKOFF' || p === 'OFF' || p === 'WOA')) return 'WO'
    if (hasMatch(p => p === 'H' || p === 'HO' || p === 'HOLIDAY' || p === 'HOA')) return 'H'

    // 5. Absent (priority 5)
    if (hasMatch(p => p === 'A' || p === '0' || p === 'ABSENT' || p.includes('LOP'))) return 'A'

    return parts[0] || ''
  }

  // Build normalized rawData rows keyed by dateStr (for processExcelInBrowser compatibility)
  const rawData = []
  const detectedMonth = dateColMap.length > 0
    ? `${dateColMap[0].dt.getFullYear()}-${String(dateColMap[0].dt.getMonth() + 1).padStart(2, '0')}`
    : '2026-08'

  for (let ri = dataStartRowIdx; ri < rows.length; ri++) {
    const row = rows[ri] || []
    const serial = row[empCodeColIdx - 1]  // col before empCode is serial
    if (serial === null || serial === undefined) continue  // no serial = not employee row
    const empCode = row[empCodeColIdx]
    if (!empCode) continue
    const empCodeStr = String(empCode).trim()
    if (!empCodeStr || ['code', 'employee code', 'emp code'].includes(empCodeStr.toLowerCase())) continue

    const empName = row[empNameColIdx] ? String(row[empNameColIdx]).trim() : empCodeStr
    const rowObj = { 'emp id': empCodeStr, 'name': empName }

    dateColMap.forEach(({ colIdx, dateStr }) => {
      const rawVal = row[colIdx]
      rowObj[dateStr] = normalizeStatus(rawVal)
    })

    rawData.push(rowObj)
  }

  // Build a fake workbook structure that processExcelInBrowser can consume
  const fakeWb = { SheetNames: [sheetName], Sheets: { [sheetName]: sheet }, __rawData__: rawData }
  fakeWb.__detectedMonth__ = detectedMonth
  fakeWb.__dateColKeys__ = dateColMap.map((d: any) => d.dateStr)

  return { rawData, detectedMonth, dateColMap, fakeWb }
}

// --- Universal Processor: Handles Matrix Sheets, Raw Logs, & Leave Sheets ---
function processExcelInBrowser(workbook, config, customMappings = {}, rawDataOverride = null) {
  let rawData = rawDataOverride || workbook?.__rawData__
  if (!rawData && workbook && workbook.Sheets) {
    const sheetName = workbook.SheetNames[0]
    const sheet = workbook.Sheets[sheetName]
    if (sheet?.__rawData__) rawData = sheet.__rawData__
  }
  if (!rawData || !rawData.length) throw new Error("Empty sheet")
  const cols = Object.keys(rawData[0])
  const detected = autoDetectColumns(cols)

  const mappings = { ...detected, ...customMappings }

  let dateColsInfo = []
  let detectedMonth = config.month || '2026-08'

  cols.forEach(colKey => {
    const colStr = String(colKey).trim()
    const dmY = colStr.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/)
    const Ymd = colStr.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/)
    if (dmY) {
      const dNum = parseInt(dmY[1], 10)
      const mNum = parseInt(dmY[2], 10)
      let yNum = parseInt(dmY[3], 10)
      if (yNum < 100) yNum += 2000
      const dateStr = getLocalDateString(yNum, mNum, dNum)
      detectedMonth = `${yNum}-${String(mNum).padStart(2, '0')}`
      dateColsInfo.push({ colKey, dateStr, dayNum: dNum })
    } else if (Ymd) {
      const yNum = parseInt(Ymd[1], 10)
      const mNum = parseInt(Ymd[2], 10)
      const dNum = parseInt(Ymd[3], 10)
      const dateStr = getLocalDateString(yNum, mNum, dNum)
      detectedMonth = `${yNum}-${String(mNum).padStart(2, '0')}`
      dateColsInfo.push({ colKey, dateStr, dayNum: dNum })
    } else {
      const dNum = parseInt(colStr, 10)
      if (!isNaN(dNum) && dNum >= 1 && dNum <= 31 && String(dNum) === colStr) {
        const [yStr, mStr] = (detectedMonth).split('-')
        const dateStr = getLocalDateString(parseInt(yStr, 10), parseInt(mStr, 10), dNum)
        dateColsInfo.push({ colKey, dateStr, dayNum: dNum })
      }
    }
  })

  const isDailySummaryLog = cols.some(c => c.toLowerCase().includes('attendance date')) && cols.some(c => c.toLowerCase().includes('punch records')) && cols.some(c => c.toLowerCase().includes('status'))
  const isMatrixSheet = !isDailySummaryLog && (dateColsInfo.length >= 4 || cols.length >= 25)

  if (isDailySummaryLog) {
    // --- BRANCH C: DAILY SUMMARY CSV LOGS ---
    // Find exact column keys
    const dateColKey = cols.find(c => c.toLowerCase().includes('attendance date'))
    const punchColKey = cols.find(c => c.toLowerCase().includes('punch records'))
    const statusColKey = cols.find(c => c.toLowerCase() === 'status code' || c.toLowerCase() === 'att status') || cols.find(c => c.toLowerCase().includes('status'))
    const empIdKey = cols.find(c => c.toLowerCase().includes('employee code') || c.toLowerCase().includes('emp id')) || cols[1]
    const empNameKey = cols.find(c => c.toLowerCase().includes('employee name')) || empIdKey
    const deptKey = cols.find(c => c.toLowerCase().includes('department'))
    const dojKey = cols.find(c => c.toLowerCase() === 'doj' || c.toLowerCase().includes('date of joining') || c.toLowerCase().includes('joining date'))
    const inTimeKey = cols.find(c => c.toLowerCase().includes('in time'))
    const outTimeKey = cols.find(c => c.toLowerCase().includes('out time'))

    const targetMonthStr = config.month || detectedMonth || '2026-08'
    let allDates = getFullMonthDates(targetMonthStr)
    const holidaySet = new Set((config.holidays || []).map((h: any) => { try { return new Date(h).toISOString().split('T')[0] } catch { return h } }))
    const weekoff = config.weekoff || [0]

    // Find the maximum date actually present in the file to stop processing early
    let maxDateMs = 0
    rawData.forEach((row: any) => {
      const dtStr = String(row[dateColKey] || '').trim()
      if (dtStr) {
        const ms = new Date(dtStr).getTime()
        if (!isNaN(ms) && ms > maxDateMs) maxDateMs = ms
      }
    })

    let processedDaysCount = 0
    if (maxDateMs > 0) {
      processedDaysCount = allDates.filter((d: any) => new Date(d + 'T00:00:00').getTime() <= maxDateMs).length
    } else {
      processedDaysCount = allDates.length
    }

    let matrix: any[] = []
    let summary: any[] = []
    let daily: any[] = []
    let cleaned = []
    let employees = []

    let totalPresent = 0, totalAbsent = 0, totalHalfDay = 0, totalHoliday = 0, totalWeekoff = 0, totalLate = 0, grandTotalHours = 0

    const grouped = {}
    rawData.forEach((row: any) => {
      let emp_id = String(row[empIdKey] || row[empNameKey] || '').trim()
      if (!emp_id || emp_id.toLowerCase() === 'nan') return
      if (!grouped[emp_id]) {
        grouped[emp_id] = {
          emp_id,
          emp_name: String(row[empNameKey] || emp_id).trim(),
          department: String(deptKey && row[deptKey] ? row[deptKey] : 'General').trim(),
          doj: dojKey && row[dojKey] ? parseFlexibleDate(row[dojKey]) : null,
          rows: []
        }
      }
      grouped[emp_id].rows.push(row)
    })

    const leaveBalances = workbook?.__leaveBalances__ || {}

    Object.values(grouped).forEach(emp => {
      employees.push({ emp_id: emp.emp_id, emp_name: emp.emp_name, department: emp.department, doj: emp.doj })
      let matrixRow = { emp_id: emp.emp_id, emp_name: emp.emp_name, department: emp.department, doj: emp.doj }

      let present = 0, absent = 0, half = 0, hol = 0, wo = 0, late = 0, totalH = 0
      let plCount = 0, clCount = 0, slCount = 0
      let unassignedAbsence = 0
      let deductibleUnassignedAbsence = 0, deductiblePlCount = 0, deductibleClCount = 0, deductibleSlCount = 0

      const dateMap = {}
      emp.rows.forEach((r: any) => {
        const dtStr = String(r[dateColKey] || '').trim()
        const dtObj = new Date(dtStr)
        if (isNaN(dtObj)) return
        const yStr = dtObj.getFullYear()
        const mStr = String(dtObj.getMonth() + 1).padStart(2, '0')
        const dStr = String(dtObj.getDate()).padStart(2, '0')
        const standardDate = `${yStr}-${mStr}-${dStr}`
        dateMap[standardDate] = r
      })

      allDates.forEach(dateStr => {
        const dObj = new Date(dateStr + 'T00:00:00')
        if (maxDateMs > 0 && dObj.getTime() > maxDateMs) {
          matrixRow[dateStr] = '-'
          return // Skip future dates but ensure they are marked as '-'
        }

        // Skip dates before Date of Joining
        if (emp.doj && !isNaN(emp.doj.getTime()) && dObj.getTime() < emp.doj.getTime()) {
          matrixRow[dateStr] = '-'
          return
        }

        const r = dateMap[dateStr]

        let status = 'A'
        let first_punch = '00:00:00'
        let last_punch = '00:00:00'
        let punch_count = 0
        let all_punches: string[] = []

        if (r) {
          status = String(r[statusColKey] || '').trim().toUpperCase() || 'A'
          const punches = String(r[punchColKey] || '').trim()

          if (punches && punches !== '00:00') {
            const timeMatches = punches.match(/\d{2}:\d{2}(:\d{2})?/g)
            if (timeMatches && timeMatches.length > 0) {
              first_punch = timeMatches[0]
              last_punch = timeMatches[timeMatches.length - 1]
              punch_count = timeMatches.length
              all_punches = timeMatches
            }
          }
          if (punch_count === 0 && inTimeKey && outTimeKey) {
            const inT = String(r[inTimeKey] || '').trim()
            const outT = String(r[outTimeKey] || '').trim()
            if (inT && inT !== '00:00' && inT !== '00:00:00') {
              first_punch = inT; last_punch = outT || inT; punch_count = 2
              all_punches = (outT && outT !== inT) ? [inT, outT] : [inT]
            }
          }
        } else {
          const isDefaultWeekoff = weekoff.includes(dObj.getDay())
          const isHoliday = holidaySet.has(dateStr)
          if (isHoliday) status = 'H'
          else if (isDefaultWeekoff) status = 'WO'
        }

        let actualHours = 0
        if (first_punch !== '00:00:00' && last_punch !== '00:00:00') {
          const [h1, m1] = first_punch.split(':').map(Number)
          const [h2, m2] = last_punch.split(':').map(Number)
          if (!isNaN(h1) && !isNaN(h2)) {
            actualHours = (h2 + m2 / 60) - (h1 + m1 / 60)
            if (actualHours < 0) actualHours += 24
          }
        }

        const isDefaultWeekoff = weekoff.includes(dObj.getDay())
        const isHoliday = holidaySet.has(dateStr)
        if (isHoliday) {
          status = 'H'
        } else if (isDefaultWeekoff && actualHours === 0 && (status === 'A' || status === '0' || status === 'ABSENT' || status === '' || status === '-' || status.includes('WO') || status === 'PL' || status === 'CL' || status === 'SL' || status === 'LWP')) {
          status = 'WO'
        }

        if (actualHours > 0) {
          if (actualHours >= (config.full_day_hours || 8.5)) {
            status = 'P'
          } else if (actualHours >= 5) {
            status = '3/4P'
          } else if (actualHours >= (config.working_hours || 4.5)) {
            status = '1/2P'
          }
          // Less than 4.5 hours retains its original status (could be A, WO, H, etc.)
        }

        let displayStatus = 'A'
        if (status === 'P' || status.includes('PRESENT')) { present++; totalH += actualHours > 0 ? actualHours : (config.full_day_hours || 8.5); displayStatus = 'P' }
        else if (status.includes('1/2') || status === 'HD' || status.includes('HALF')) { half++; totalH += actualHours > 0 ? actualHours : (config.working_hours || 4.5); displayStatus = '1/2P'; unassignedAbsence += 0.5 }
        else if (status.includes('3/4')) { present++; totalH += actualHours > 0 ? actualHours : ((config.full_day_hours || 8.5) * 0.75); displayStatus = '3/4P'; unassignedAbsence += 0.25 }
        else if (status === 'WO' || status.includes('WEEKOFF') || status.includes('WOA')) { wo++; totalH += actualHours; displayStatus = 'WO' }
        else if (status === 'H' || status === 'HO' || status.includes('HOA') || status.includes('HOLIDAY')) { hol++; totalH += actualHours; displayStatus = 'H' }
        else if (status === 'PL') { plCount++; present++; totalH += actualHours > 0 ? actualHours : (config.full_day_hours || 8.5); displayStatus = 'PL' }
        else if (status === 'CL') { clCount++; present++; totalH += actualHours > 0 ? actualHours : (config.full_day_hours || 8.5); displayStatus = 'CL' }
        else if (status === 'SL') { slCount++; present++; totalH += actualHours > 0 ? actualHours : (config.full_day_hours || 8.5); displayStatus = 'SL' }
        else { absent++; totalH += actualHours; displayStatus = 'A'; unassignedAbsence += 1 }

        const isDeductible = dObj.getDate() >= (config.payroll_cutoff_date || 25)
        if (isDeductible) {
          if (displayStatus === '1/2P' || displayStatus === 'HD') deductibleUnassignedAbsence += 0.5
          else if (displayStatus === '3/4P') deductibleUnassignedAbsence += 0.25
          else if (displayStatus === 'A') deductibleUnassignedAbsence += 1
          else if (displayStatus === 'PL') deductiblePlCount += 1
          else if (displayStatus === 'CL') deductibleClCount += 1
          else if (displayStatus === 'SL') deductibleSlCount += 1
        }

        matrixRow[dateStr] = displayStatus

        daily.push({
          emp_id: emp.emp_id, emp_name: emp.emp_name, department: emp.department,
          date: dateStr,
          day: dObj.toLocaleDateString('en-US', { weekday: 'short' }),
          first_punch,
          last_punch,
          punch_count,
          all_punches,
          hours: (status === 'P' ? (config.full_day_hours || 8.5) : (status.includes('1/2') ? (config.working_hours || 4.5) : 0)),
          status: displayStatus,
          late: 'No',
          is_holiday: status === 'H' || status.includes('HOA'),
          is_weekoff: status === 'WO' || status.includes('WOA')
        })
      })
      matrix.push(matrixRow)

      totalPresent += present
      totalAbsent += absent
      totalHalfDay += half
      totalHoliday += hol
      totalWeekoff += wo
      grandTotalHours += totalH

      const empBalances = leaveBalances[normalizeEmpId(emp.emp_id)] || {}
      const plTotal = empBalances.pl !== undefined ? empBalances.pl : 12
      const clTotal = empBalances.cl !== undefined ? empBalances.cl : 10
      const slTotal = empBalances.sl !== undefined ? empBalances.sl : 8

      const leaveCalc = computeSequentialLeaveDeduction(deductibleUnassignedAbsence, 0, deductiblePlCount, deductibleClCount, deductibleSlCount, plTotal, clTotal, slTotal)
      const trackedDaysCount = processedDaysCount

      summary.push({
        emp_id: emp.emp_id, emp_name: emp.emp_name, department: emp.department,
        'Total Days': trackedDaysCount,
        'Present (P)': present,
        'Absent (A)': absent,
        'Half Day (HD)': half,
        'Holidays (H)': hol,
        'Week Off (WO)': wo,
        'PL Total': plTotal,
        'CL Total': clTotal,
        'SL Total': slTotal,
        'PL Used': leaveCalc.plUsed,
        'CL Used': leaveCalc.clUsed,
        'SL Used': leaveCalc.slUsed,
        'LWP Used': leaveCalc.lwpUsed,
        'PL Remaining': leaveCalc.plRemaining,
        'CL Remaining': leaveCalc.clRemaining,
        'SL Remaining': leaveCalc.slRemaining,
        'Late Marks': late,
        'Total Hours': round2(totalH),
        'Avg Hours/Day': round2(totalH / Math.max(present + half, 1)),
        'Attendance %': round2((present + half * 0.5) / Math.max(trackedDaysCount - hol - wo, 1) * 100)
      })
    })

    const leaveDetails = buildLeaveDetailsList(matrix, allDates, leaveBalances)

    const stats = {
      totalEmployees: employees.length,
      totalPunches: daily.length,
      present: totalPresent,
      absent: totalAbsent,
      halfDay: totalHalfDay,
      holiday: totalHoliday,
      weekoff: totalWeekoff,
      lateMarks: totalLate,
      grandTotalHours: round2(grandTotalHours),
      avgHoursPerEmp: employees.length ? round2(grandTotalHours / employees.length) : 0,
      overallAttendancePct: summary.length ? round2(summary.reduce((a, s) => a + s['Attendance %'], 0) / summary.length) : 0
    }

    return { cleaned, daily, matrix, summary, leaveDetails, allDates, employees, detectedCols: detected, stats, leaveBalances: workbook?.__leaveBalances__ || {} }
  } else if (isMatrixSheet) {
    const empIdCol = mappings.emp_id || cols[0]
    const empNameCol = mappings.emp_name || (cols.length > 1 ? cols[1] : empIdCol)
    const deptCol = mappings.department || null

    const dataCols = cols.filter(c => c !== empIdCol && c !== empNameCol && c !== deptCol)
    const targetMonthStr = config.month || detectedMonth || '2026-08'
    const allDates = getFullMonthDates(targetMonthStr)

    const hasDateColumns = (workbook && workbook.__dateColKeys__ && workbook.__dateColKeys__.length > 0) || dateColsInfo.length > 0
    const datesPresentInExcel = new Set(
      (workbook && workbook.__dateColKeys__ && workbook.__dateColKeys__.length > 0)
        ? workbook.__dateColKeys__
        : dateColsInfo.map(info => info.dateStr)
    )

    let matrix: any[] = []
    let summary: any[] = []
    let daily: any[] = []
    let cleaned = []
    let employees = []

    let totalPresent = 0, totalAbsent = 0, totalHalfDay = 0, totalHoliday = 0, totalWeekoff = 0, totalLate = 0

    rawData.forEach((row: any) => {
      let emp_id = String(row[empIdCol] || '').trim()
      if (!emp_id || emp_id.toLowerCase() === 'nan' || emp_id.toLowerCase() === 'null') return
      if (emp_id === '1' || emp_id.toLowerCase() === 'emp id' || emp_id.toLowerCase().includes('employee')) return

      let emp_name = String(row[empNameCol] || emp_id).trim()
      let dept = deptCol ? String(row[deptCol] || 'General') : 'General'

      employees.push({ emp_id, emp_name, department: dept })

      let matrixRow = { emp_id, emp_name, department: dept }
      let present = 0, absent = 0, half = 0, hol = 0, wo = 0, late = 0, totalH = 0
      let plCount = 0, clCount = 0, slCount = 0
      let unassignedAbsence = 0
      let deductibleUnassignedAbsence = 0, deductiblePlCount = 0, deductibleClCount = 0, deductibleSlCount = 0

      allDates.forEach((dateStr, dayIndex) => {
        let rawVal = ''
        let hasCol = false
        const matchingColInfo = dateColsInfo.find(info => info.dayNum === (dayIndex + 1))
        if (matchingColInfo && row[matchingColInfo.colKey] !== undefined) {
          rawVal = String(row[matchingColInfo.colKey]).trim().toUpperCase()
          hasCol = true
        } else if (dayIndex < dataCols.length) {
          rawVal = String(row[dataCols[dayIndex]] || '').trim().toUpperCase()
          hasCol = true
        }

        let status = 'A'
        const isFutureDay = hasDateColumns && !datesPresentInExcel.has(dateStr)
        const dObj = new Date(dateStr + 'T00:00:00')
        const isDefaultWeekoff = (config.weekoff || [0]).includes(dObj.getDay())

        if (isDefaultWeekoff && !isFutureDay && (rawVal === 'A' || rawVal === '0' || rawVal === 'ABSENT' || rawVal.includes('WO') || rawVal === 'PL' || rawVal === 'CL' || rawVal === 'SL' || rawVal === 'LWP')) {
          rawVal = 'WO'
          hasCol = true
        }

        if (isFutureDay) {
          status = '-'
        } else if (hasCol && rawVal === '') {
          status = '-'
        } else if (rawVal === '3/4P' || rawVal.includes('3/4P') || rawVal === '¾P' || rawVal.includes('¾P')) {
          status = '3/4P'
          present++
          unassignedAbsence += 0.25
          totalH += (config.full_day_hours || 8.5) * 0.75
        } else if (rawVal === '1/2P' || rawVal.includes('1/2P') || rawVal === 'HD' || rawVal === 'HALF' || rawVal === '½P' || rawVal.includes('½P')) {
          status = '1/2P'
          half++
          totalH += (config.working_hours || 4.5)
          let explicitAssigned = false
          if (rawVal.includes('CL')) { clCount += 0.5; explicitAssigned = true }
          if (rawVal.includes('PL')) { plCount += 0.5; explicitAssigned = true }
          if (rawVal.includes('SL')) { slCount += 0.5; explicitAssigned = true }
          if (!explicitAssigned) unassignedAbsence += 0.5
        } else if (rawVal === 'P' || rawVal === '1' || rawVal === 'PRESENT') {
          status = 'P'
          present++
          totalH += (config.full_day_hours || 8.5)
        } else if (rawVal === 'WO' || rawVal === 'OFF' || rawVal === 'WEEKOFF') {
          status = 'WO'
          wo++
        } else if (rawVal === 'H' || rawVal === 'HO' || rawVal === 'HOLIDAY') {
          status = 'H'
          hol++
        } else if (rawVal === 'PL' || rawVal === 'PAID LEAVE') {
          status = 'PL'; plCount++
        } else if (rawVal === 'CL' || rawVal === 'CASUAL LEAVE') {
          status = 'CL'; clCount++
        } else if (rawVal === 'SL' || rawVal === 'SICK LEAVE') {
          status = 'SL'; slCount++
        } else {
          // If it's A, 0, ABSENT, or anything unrecognized, check if it's actually a holiday or weekoff first!
          const dObj = new Date(dateStr + 'T00:00:00')
          const isDefaultWeekoff = (config.weekoff || [0]).includes(dObj.getDay())
          const isHoliday = (config.holidays || []).includes(dateStr)

          if (isHoliday) {
            status = 'H'
            hol++
          } else if (isDefaultWeekoff) {
            status = 'WO'
            wo++
          } else if (rawVal === 'A' || rawVal === '0' || rawVal === 'ABSENT' || rawVal === '' || rawVal === '-') {
            status = 'A'
            absent++
            unassignedAbsence += 1
          } else {
            status = 'A'
            absent++
            unassignedAbsence += 1
          }
        }

        const isDeductible = dObj.getDate() >= (config.payroll_cutoff_date || 25)
        if (isDeductible) {
          if (status === '1/2P' || status === 'HD') { deductibleUnassignedAbsence += 0.5; if (rawVal.includes('PL')) deductiblePlCount += 0.5; else if (rawVal.includes('CL')) deductibleClCount += 0.5; else if (rawVal.includes('SL')) deductibleSlCount += 0.5; }
          else if (status === '3/4P') deductibleUnassignedAbsence += 0.25
          else if (status === 'A') deductibleUnassignedAbsence += 1
          else if (status === 'PL') deductiblePlCount += 1
          else if (status === 'CL') deductibleClCount += 1
          else if (status === 'SL') deductibleSlCount += 1
        }

        matrixRow[dateStr] = status

        if (status !== '-') {
          const dObj = new Date(dateStr + 'T00:00:00')
          daily.push({
            emp_id, emp_name, department: dept,
            date: dateStr,
            day: dObj.toLocaleDateString('en-US', { weekday: 'short' }),
            first_punch: (status === 'P' || status === '3/4P') ? '09:00:00' : '00:00:00',
            last_punch: (status === 'P' || status === '3/4P') ? '18:00:00' : '00:00:00',
            punch_count: (status === 'P' || status === '3/4P') ? 2 : 0,
            hours: status === 'P' ? (config.full_day_hours || 8.5) :
              (status === '3/4P' ? (config.full_day_hours || 8.5) * 0.75 :
                (status === '1/2P' || status === 'HD' ? (config.working_hours || 4.5) : 0)),
            status,
            late: 'No',
            is_holiday: status === 'H',
            is_weekoff: status === 'WO'
          })
        }
      })

      matrix.push(matrixRow)

      totalPresent += present
      totalAbsent += absent
      totalHalfDay += half
      totalHoliday += hol
      totalWeekoff += wo
      totalLate += late

      const leaveBalances = workbook?.__leaveBalances__ || {}
      const empBalances = leaveBalances[normalizeEmpId(emp_id)] || {}
      const plTotal = empBalances.pl !== undefined ? empBalances.pl : 12
      const clTotal = empBalances.cl !== undefined ? empBalances.cl : 10
      const slTotal = empBalances.sl !== undefined ? empBalances.sl : 8

      // Apply Sequential Priority Deduction Rule: PL -> CL -> SL -> LWP
      const leaveCalc = computeSequentialLeaveDeduction(deductibleUnassignedAbsence, 0, deductiblePlCount, deductibleClCount, deductibleSlCount, plTotal, clTotal, slTotal)

      const trackedDaysCount = allDates.filter((d: any) => matrixRow[d] !== '-').length
      summary.push({
        emp_id, emp_name, department: dept,
        'Total Days': trackedDaysCount,
        'Present (P)': present,
        'Absent (A)': absent,
        'Half Day (HD)': half,
        'Holidays (H)': hol,
        'Week Off (WO)': wo,
        'PL Total': plTotal,
        'CL Total': clTotal,
        'SL Total': slTotal,
        'PL Used': leaveCalc.plUsed,
        'CL Used': leaveCalc.clUsed,
        'SL Used': leaveCalc.slUsed,
        'LWP Used': leaveCalc.lwpUsed,
        'PL Remaining': leaveCalc.plRemaining,
        'CL Remaining': leaveCalc.clRemaining,
        'SL Remaining': leaveCalc.slRemaining,
        'Late Marks': late,
        'Total Hours': round2(totalH),
        'Avg Hours/Day': round2(totalH / Math.max(present + half, 1)),
        'Attendance %': round2((present + half * 0.5) / Math.max(trackedDaysCount - hol - wo, 1) * 100)
      })
    })

    const leaveDetails = buildLeaveDetailsList(matrix, allDates, workbook?.__leaveBalances__ || {})

    const stats = {
      totalEmployees: employees.length,
      totalPunches: daily.length,
      present: totalPresent,
      absent: totalAbsent,
      halfDay: totalHalfDay,
      holiday: totalHoliday,
      weekoff: totalWeekoff,
      lateMarks: totalLate,
      grandTotalHours: round2(summary.reduce((acc, s) => acc + (s['Total Hours'] || 0), 0)),
      avgHoursPerEmp: employees.length ? round2(summary.reduce((acc, s) => acc + (s['Total Hours'] || 0), 0) / employees.length) : 0,
      overallAttendancePct: summary.length ? round2(summary.reduce((a, s) => a + s['Attendance %'], 0) / summary.length) : 0
    }

    return { cleaned, daily, matrix, summary, leaveDetails, allDates, employees, detectedCols: detected, stats, leaveBalances: workbook?.__leaveBalances__ || {} }
  }

  // --- BRANCH B: RAW PUNCH LOGS SHEET ---
  const empIdCol = mappings.emp_id || cols[0]
  const empNameCol = mappings.emp_name || empIdCol
  const dateCol = mappings.date
  const timeCol = mappings.time
  const dateTimeCol = mappings.datetime
  const deptCol = mappings.department

  let cleaned = []
  for (let row of rawData) {
    let emp_id = String(row[empIdCol] || '').trim()
    if (!emp_id || emp_id.toLowerCase() === 'nan' || emp_id.toLowerCase() === 'null') continue
    let emp_name = String(row[empNameCol] || emp_id).trim()
    let dept = deptCol ? String(row[deptCol] || 'General') : 'General'

    let dt = null
    if (dateTimeCol && row[dateTimeCol]) {
      dt = parseFlexibleDate(row[dateTimeCol])
    } else if (dateCol && row[dateCol]) {
      dt = parseFlexibleDate(row[dateCol], timeCol ? row[timeCol] : null)
    } else if (timeCol && row[timeCol]) {
      dt = parseFlexibleDate(row[timeCol])
    }

    if (!dt || isNaN(dt)) {
      for (let c of cols) {
        if (row[c] && c !== empIdCol && c !== empNameCol) {
          const tryDt = parseFlexibleDate(row[c])
          if (tryDt && !isNaN(tryDt)) {
            dt = tryDt; break
          }
        }
      }
    }

    if (!dt || isNaN(dt)) dt = new Date()

    cleaned.push({
      emp_id,
      emp_name,
      department: dept,
      punch_datetime: dt,
      date: getLocalDateString(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()),
      time: dt.toTimeString().split(' ')[0]
    })
  }

  cleaned.sort((a: any, b: any) => a.emp_id.localeCompare(b.emp_id) || a.punch_datetime - b.punch_datetime)

  const holidaySet = new Set((config.holidays || []).map((h: any) => { try { return new Date(h).toISOString().split('T')[0] } catch { return h } }))
  const weekoff = config.weekoff || [0]
  const lateThreshold = config.late_threshold || "10:00"
  const [lateH, lateM] = lateThreshold.split(':').map(Number)

  const grouped = {}
  cleaned.forEach((r: any) => { const key = `${r.emp_id}__${r.date}`; if (!grouped[key]) grouped[key] = []; grouped[key].push(r) })

  let daily: any[] = []
  Object.entries(grouped).forEach(([key, punches]) => {
    (punches as any).sort((a: any, b: any) => a.punch_datetime - b.punch_datetime)
    const first = (punches as any)[0]; const last = punches[(punches as any).length - 1]
    const dateObj = new Date(first.date)
    const hours = (punches as any).length > 1 ? (last.punch_datetime - first.punch_datetime) / 1000 / 3600 : 0
    const isHoliday = holidaySet.has(first.date)
    const isWeekoff = weekoff.includes(dateObj.getDay())

    let status = 'A'
    if (isHoliday) status = 'H'
    else if (isWeekoff) status = 'WO'
    else {
      if (hours >= (config.full_day_hours || 8.5)) status = 'P'
      else if (hours >= (config.working_hours || 4.5)) status = 'HD'
      else if ((punches as any).length >= 1) status = 'P'
    }

    const firstHour = first.punch_datetime.getHours() + first.punch_datetime.getMinutes() / 60
    const lateLimit = lateH + lateM / 60
    const isLate = firstHour > lateLimit && !isHoliday && !isWeekoff

    daily.push({
      emp_id: first.emp_id,
      emp_name: first.emp_name,
      department: first.department,
      date: first.date,
      day: dateObj.toLocaleDateString('en-US', { weekday: 'short' }),
      first_punch: first.time,
      last_punch: last.time,
      punch_count: (punches as any).length,
      all_punches: (punches as any).map((p: any) => p.time),
      hours: round2(hours),
      status,
      late: isLate ? 'Yes' : 'No',
      is_holiday: isHoliday,
      is_weekoff: isWeekoff
    })
  })

  const allDates = getFullMonthDates(config.month || detectedMonth)
  const employees = [...new Map(daily.map((d: any) => [d.emp_id, { emp_id: d.emp_id, emp_name: d.emp_name, department: d.department }])).values()]
  let matrix: any[] = [], summary = []

  let totalPresent = 0, totalAbsent = 0, totalHalfDay = 0, totalHoliday = 0, totalWeekoff = 0, totalLate = 0, grandTotalHours = 0

  employees.forEach(emp => {
    let empDaily = daily.filter((d: any) => d.emp_id === emp.emp_id)
    let empMap = Object.fromEntries(empDaily.map((d: any) => [d.date, d]))
    let row = { emp_id: emp.emp_id, emp_name: emp.emp_name, department: emp.department }
    let present = 0, absent = 0, half = 0, hol = 0, wo = 0, late = 0, totalH = 0

    allDates.forEach(dateStr => {
      const rec = empMap[dateStr]
      if (rec) {
        row[dateStr] = rec.status
        if (rec.status === 'P') present++
        else if (rec.status === 'A') absent++
        else if (rec.status === 'HD') half++
        else if (rec.status === 'H') hol++
        else if (rec.status === 'WO') wo++

        if (rec.late === 'Yes') late++
        totalH += rec.hours
      } else {
        const dObj = new Date(dateStr)
        const isH = holidaySet.has(dateStr)
        const isW = weekoff.includes(dObj.getDay())
        if (isH) { row[dateStr] = 'H'; hol++ }
        else if (isW) { row[dateStr] = 'WO'; wo++ }
        else { row[dateStr] = 'A'; absent++ }
      }
    })

    matrix.push(row)

    totalPresent += present
    totalAbsent += absent
    totalHalfDay += half
    totalHoliday += hol
    totalWeekoff += wo
    totalLate += late
    grandTotalHours += totalH

    const leaveBalances = workbook?.__leaveBalances__ || {}
    const empBalances = leaveBalances[normalizeEmpId(emp.emp_id)] || {}
    const plTotal = empBalances.pl !== undefined ? empBalances.pl : 12
    const clTotal = empBalances.cl !== undefined ? empBalances.cl : 10
    const slTotal = empBalances.sl !== undefined ? empBalances.sl : 8

    // Apply Sequential Priority Deduction Rule: PL -> CL -> SL -> LWP
    const leaveCalc = computeSequentialLeaveDeduction(absent, half, 0, 0, 0, plTotal, clTotal, slTotal)

    summary.push({
      emp_id: emp.emp_id,
      emp_name: emp.emp_name,
      department: emp.department,
      'Total Days': allDates.length,
      'Present (P)': present,
      'Absent (A)': absent,
      'Half Day (HD)': half,
      'Holidays (H)': hol,
      'Week Off (WO)': wo,
      'PL Total': plTotal,
      'CL Total': clTotal,
      'SL Total': slTotal,
      'PL Used': leaveCalc.plUsed,
      'CL Used': leaveCalc.clUsed,
      'SL Used': leaveCalc.slUsed,
      'LWP Used': leaveCalc.lwpUsed,
      'PL Remaining': leaveCalc.plRemaining,
      'CL Remaining': leaveCalc.clRemaining,
      'SL Remaining': leaveCalc.slRemaining,
      'Late Marks': late,
      'Total Hours': round2(totalH),
      'Avg Hours/Day': round2(totalH / Math.max(present + half, 1)),
      'Attendance %': round2((present + half * 0.5) / Math.max(allDates.length - hol - wo, 1) * 100)
    })
  })

  const leaveDetails = buildLeaveDetailsList(matrix, allDates, workbook?.__leaveBalances__ || {})

  const stats = {
    totalEmployees: employees.length,
    totalPunches: cleaned.length,
    present: totalPresent,
    absent: totalAbsent,
    halfDay: totalHalfDay,
    holiday: totalHoliday,
    weekoff: totalWeekoff,
    lateMarks: totalLate,
    grandTotalHours: round2(grandTotalHours),
    avgHoursPerEmp: employees.length ? round2(grandTotalHours / employees.length) : 0,
    overallAttendancePct: summary.length
      ? round2(summary.reduce((acc, s) => acc + s['Attendance %'], 0) / summary.length)
      : 0
  }

  return { cleaned, daily, matrix, summary, leaveDetails, allDates, employees, detectedCols: detected, stats, leaveBalances: workbook?.__leaveBalances__ || {} }
}

function generateSampleWorkbook() {
  const empList = [
    { id: 'EMP1001', name: 'James Smith', dept: 'Engineering' },
    { id: 'EMP1002', name: 'Sophia Chen', dept: 'Product' },
    { id: 'EMP1003', name: 'Marcus Vance', dept: 'Design' },
    { id: 'EMP1004', name: 'Elena Rostova', dept: 'HR & Ops' },
    { id: 'EMP1005', name: 'David Miller', dept: 'Engineering' }
  ]

  const sampleRows: any[] = []
  const year = 2026, month = 7
  const days = 31

  for (let day = 1; day <= days; day++) {
    const dStr = getLocalDateString(year, month + 1, day)
    const dateObj = new Date(year, month, day)
    const isSunday = dateObj.getDay() === 0

    if (isSunday) continue

    empList.forEach((emp, i) => {
      const isAbsent = (day === 3 && i === 0) || (day === 5 && i === 0) || (day === 13 && i === 0)
      if (isAbsent) return

      const isLate = (day % 4 === 0 && i === 0) || (day % 6 === 0 && i === 2)
      const inHour = isLate ? 10 : 9
      const inMinute = isLate ? Math.floor(Math.random() * 25) + 5 : Math.floor(Math.random() * 15)
      const inTime = `${String(inHour).padStart(2, '0')}:${String(inMinute).padStart(2, '0')}:00`

      const outHour = 17 + (Math.random() > 0.5 ? 1 : 0)
      const outMinute = Math.floor(Math.random() * 45)
      const outTime = `${String(outHour).padStart(2, '0')}:${String(outMinute).padStart(2, '0')}:00`

      sampleRows.push({
        'Emp Code': emp.id,
        'Employee Name': emp.name,
        'Department': emp.dept,
        'Punch Date': dStr,
        'Punch Time': inTime,
        'Punch DateTime': `${dStr} ${inTime}`
      })
      sampleRows.push({
        'Emp Code': emp.id,
        'Employee Name': emp.name,
        'Department': emp.dept,
        'Punch Date': dStr,
        'Punch Time': outTime,
        'Punch DateTime': `${dStr} ${outTime}`
      })
    })
  }

  const wb = { SheetNames: ['Attendance Raw'], Sheets: { 'Attendance Raw': {} }, __rawData__: sampleRows }
  return { wb, sampleRows }
}

async function exportToExcel(data: any, config: any, fileName: any) {
  const XLSX = await getXLSX()
  const wb = XLSX.utils.book_new()

  // 1. Monthly_BasicReportForEmployee
  const matrixAoa: any[][] = []
  const dateCols = data.allDates || []
  const totalCols = 45 // Fixed 45 columns (Columns A through AS)

  // Row 1: Spacing row
  matrixAoa.push(new Array(totalCols).fill(null))

  // Row 2: Company Name Banner
  const r2 = new Array(totalCols).fill(null)
  r2[0] = config.company_name || "Plot 182"
  matrixAoa.push(r2)

  // Row 3: Report Title Banner
  const r3 = new Array(totalCols).fill(null)
  r3[0] = "Monthly Basic Attendance Report"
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
  data.matrix.forEach((row: any, idx: any) => {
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

    // Accurate calculation matching reference software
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

  // 2. Attendance Export logs
  const dailyLogHeaders = ['Attendance Date', 'Employee Code', 'Employee Name', 'Department', 'Designation', 'DOJ', 'Shift Code', 'Begin Time', 'End Time', 'In Time', 'Out Time', 'Duration', 'LateBy', 'EarlyBy', 'LeaveType', 'Leave Status', 'Att Status', 'Status Code', 'TotalDuration', 'Punch Records', 'Location', 'Unnamed: 21']
  const dailyAoa = [dailyLogHeaders]
  data.daily.forEach((row: any) => {
    dailyAoa.push([
      row.date, row.emp_id, row.emp_name, row.department || 'Security', '', '', 'NS', '00:00:00', '00:00:00',
      row.first_punch || '00:00:00', row.last_punch || '00:00:00', row.hours || 0, 0, 0, '',
      row.status === 'A' ? 'Absent' : (row.status === 'WO' ? 'WeekOff' : 'Present'),
      row.status, '', row.hours || 0, '', 'Unit 1', ''
    ])
  })

  // 3. Leave Summary
  const lsHeaders = ['Employee Name', 'Employee Code', 'Company', 'Department', 'RHO-Balance', 'COFF-Balance', 'CL-Balance', 'PL-Balance', 'SL-Balance', 'AE-COFF-Balance', 'LOP-Balance']
  const lsAoa = [lsHeaders]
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

  // 4. File format to upload
  const ffuHeaders = ['EmployeeCode', 'LeaveStatus', 'LeaveCode', 'FromDate', 'ToDate', 'IsApproved', 'ApprovedBy', 'Remarks', 'Reason', 'Session']
  const ffuAoa = [
    ffuHeaders,
    [null, null, null, null, null, 1.0, 'Smart', 'test', 'test', null],
    [], [],
    ['Leave status \nNo. of days leave applied\nLeave code\nSL, PL, CL']
  ]

  // 5. Leave rules
  const lrHeaders = ['Unnamed: 0', 'Unnamed: 1', 'Unnamed: 2']
  const lrAoa = [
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

  XLSX.writeFile(wb, fileName)
}

function HelicalWaterBackground() {
  return (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        background: `
          radial-gradient(circle at 20% 30%, rgba(40, 38, 127, 0.45) 0%, transparent 60%),
          radial-gradient(circle at 80% 70%, rgba(30, 27, 75, 0.5) 0%, transparent 70%),
          linear-gradient(135deg, #090d16 0%, #0f172a 100%)
        `
      }}
    />
  )
}

window.resolveAttendanceStatus = resolveAttendanceStatus;

// Day-detail punch popup helpers: parse "HH:MM[:SS]" to minutes, format durations
function punchTimeToMinutes(t: any): number | null {
  if (!t) return null
  const parts = String(t).split(':').map(Number)
  if (parts.length < 2 || parts.some(isNaN)) return null
  return parts[0] * 60 + parts[1] + (parts[2] ? parts[2] / 60 : 0)
}
function formatMinutesDuration(mins: number): string {
  if (isNaN(mins) || mins < 0) return '—'
  const h = Math.floor(mins / 60)
  const m = Math.round(mins % 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}
export default function App() {
  const store = useAttendanceStore();
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('app-theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const activeTransitionRef = useRef<any>(null);
  const activeSwitchElRef = useRef<HTMLElement | null>(null);

  const toggleTheme = useCallback((val?: boolean, origin?: { x: number; y: number; element?: HTMLElement | null }) => {
    const isReducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const toDark = typeof val === 'boolean' ? val : !document.documentElement.classList.contains('dark');

    // 1. Locate trigger switch element and coordinates
    let x = origin?.x;
    let y = origin?.y;
    let switchEl: HTMLElement | null = origin?.element || null;

    if (!switchEl) {
      switchEl = (document.querySelector('#admin-header-theme-switch')
        || document.querySelector('#employee-portal-theme-switch')
        || document.querySelector('#modern-login-theme-switch')
        || document.querySelector('#user-profile-theme-switch')
        || document.querySelector('#mobile-theme-switch')
        || document.querySelector('.switch')) as HTMLElement | null;
    }

    if (switchEl && (x == null || y == null)) {
      const r = switchEl.getBoundingClientRect();
      x = r.left + r.width / 2;
      y = r.top + r.height / 2;
    } else if (x == null || y == null) {
      x = window.innerWidth / 2;
      y = window.innerHeight / 2;
    }

    // 2. Abort any previous transition cleanly so rapid continuous clicks never clash
    if (activeTransitionRef.current) {
      try {
        activeTransitionRef.current.skipTransition();
      } catch (e) {}
      activeTransitionRef.current = null;
    }
    if (activeSwitchElRef.current) {
      try {
        activeSwitchElRef.current.style.viewTransitionName = '';
      } catch (e) {}
      activeSwitchElRef.current = null;
    }

    // 3. Fallback for reduced motion or browsers without startViewTransition
    if (isReducedMotion || typeof (document as any).startViewTransition !== 'function') {
      if (toDark) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('app-theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('app-theme', 'light');
      }
      setIsDark(toDark);
      return;
    }

    // 4. Compute viewport diagonal radius to ensure complete screen coverage
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    // Set dynamic origin coordinates via CSS variables for GPU compositor
    document.documentElement.style.setProperty('--theme-x', `${x}px`);
    document.documentElement.style.setProperty('--theme-y', `${y}px`);
    document.documentElement.style.setProperty('--theme-radius', `${endRadius}px`);

    // 5. Disable CSS transition lag on DOM elements during snapshot capture
    document.documentElement.classList.add('disable-theme-transitions');

    // 6. Isolate the clicked switch into its own view-transition layer so its thumb never freezes
    if (switchEl) {
      try {
        switchEl.style.viewTransitionName = 'active-apple-switch';
        activeSwitchElRef.current = switchEl;
      } catch (e) {}
    }

    try {
      const transition = (document as any).startViewTransition(() => {
        // FLUSH SYNC: forces React 18 to synchronously commit the new state BEFORE snapshot is captured!
        flushSync(() => {
          if (toDark) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('app-theme', 'dark');
          } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('app-theme', 'light');
          }
          setIsDark(toDark);
        });
      });

      activeTransitionRef.current = transition;

      // Release transition disable once snapshot has been taken
      transition.ready.then(() => {
        document.documentElement.classList.remove('disable-theme-transitions');
      }).catch(() => {
        document.documentElement.classList.remove('disable-theme-transitions');
      });

      transition.finished.then(() => {
        document.documentElement.classList.remove('disable-theme-transitions');
        if (activeSwitchElRef.current) {
          try {
            activeSwitchElRef.current.style.viewTransitionName = '';
          } catch (e) {}
          activeSwitchElRef.current = null;
        }
        if (activeTransitionRef.current === transition) {
          activeTransitionRef.current = null;
        }
      }).catch(() => {
        document.documentElement.classList.remove('disable-theme-transitions');
        if (activeSwitchElRef.current) {
          try {
            activeSwitchElRef.current.style.viewTransitionName = '';
          } catch (e) {}
          activeSwitchElRef.current = null;
        }
        if (activeTransitionRef.current === transition) {
          activeTransitionRef.current = null;
        }
      });
    } catch (err) {
      if (toDark) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('app-theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('app-theme', 'light');
      }
      setIsDark(toDark);
      document.documentElement.classList.remove('disable-theme-transitions');
      if (activeSwitchElRef.current) {
        try {
          activeSwitchElRef.current.style.viewTransitionName = '';
        } catch (e) {}
        activeSwitchElRef.current = null;
      }
      activeTransitionRef.current = null;
    }
  }, []);

  useEffect(() => {
    // Initial sync on mount
    const saved = localStorage.getItem('app-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialDark = saved ? saved === 'dark' : prefersDark;
    if (initialDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const [user, setUser] = useState<any>(null)

  // Leave Approvals & Role Capabilities
  const isApprover = useMemo(() => {
    return SecurityGates.canApproveLeaves(user);
  }, [user]);

  const isEmployeeOnly = useMemo(() => {
    return SecurityGates.isEmployeeOnly(user);
  }, [user]);

  const [pendingLeaveCount, setPendingLeaveCount] = useState<number>(() => getPendingLeaveCount(user));

  useEffect(() => {
    const handleLeaveChange = () => {
      setPendingLeaveCount(getPendingLeaveCount(user));
    };
    handleLeaveChange();
    window.addEventListener('leave-requests-changed', handleLeaveChange);
    return () => window.removeEventListener('leave-requests-changed', handleLeaveChange);
  }, [user]);

  const [isAppStarting, setIsAppStarting] = useState(true)
  const [loaderLabel, setLoaderLabel] = useState('Loading Application')
  const [isPageLoading, setIsPageLoading] = useState(false)
  const navCallbackRef = useRef<(() => void) | null>(null)
  const navTimerRef = useRef<any>(null)

  const handleLoaderComplete = useCallback(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsPageLoading(false)
        navCallbackRef.current = null
      })
    })
  }, [])

  const navigateWithLoader = useCallback((callback: any, label = 'Loading Application') => {
    if (navTimerRef.current) {
      clearTimeout(navTimerRef.current)
    }

    setLoaderLabel(label)
    navCallbackRef.current = callback
    setIsPageLoading(true)

    // Execute callback midway while loader covers screen (~150ms) so target view is rendered and ready before 100%
    navTimerRef.current = setTimeout(() => {
      if (navCallbackRef.current) {
        try {
          navCallbackRef.current()
        } catch (err) {
          console.error('[Navigation Error]', err)
        }
      }
    }, 150)
  }, [])

  useEffect(() => {
    return () => {
      if (navTimerRef.current) {
        clearTimeout(navTimerRef.current)
      }
    }
  }, [])

  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [loginError, setLoginError] = useState<string>('')
  const [showPassword, setShowPassword] = useState(false)
  const [showDevWidget, setShowDevWidget] = useState(false)

  const [excelFile, setExcelFile] = useState<any>(null)
  const [pythonFile, setPythonFile] = useState<any>(null)
  const [pythonContent, setPythonContent] = useState<string>('')
  const [workbook, setWorkbook] = useState<any>(null)
  const [rawPreview, setRawPreview] = useState<any[]>([])
  const [availableCols, setAvailableCols] = useState<any[]>([])
  const [customMappings, setCustomMappings] = useState({})

  const [processed, setProcessed] = useState<any>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [dragActiveExcel, setDragActiveExcel] = useState(false)
  const [dragActivePy, setDragActivePy] = useState(false)

  // Filters & Selected Employee Modal
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [selectedDept, setSelectedDept] = useState('ALL')
  const [activeTab, setActiveTab] = useState('matrix')

  const [isDbConnected, setIsDbConnected] = useState(false)
  const [dbStatus, setDbStatus] = useState<any>(null)
  const [isMonthLoading, setIsMonthLoading] = useState(false)

  // Client-side cache: avoid re-fetching data for previously visited months
  const monthCacheRef = useRef<Record<string, any>>({})
  const employeesCacheRef = useRef<any[] | null>(null)
  const healthCheckedRef = useRef(false)

  // Direct Live Sync with PostgreSQL Database API
  useEffect(() => {
    let isMounted = true
    const targetMonth = store.selectedMonth || '2026-11'

    // If we already cached this month's data, use it instantly
    if (monthCacheRef.current[targetMonth]) {
      const cached = monthCacheRef.current[targetMonth]
      console.log(`[DB Sync] Using cached data for month: ${targetMonth}`)
      setProcessed(cached.processed)
      store.setGlobalData({
        employees: cached.employees,
        attendanceLogs: cached.daily,
        leaveBalances: cached.leaveBalances,
        isLoaded: true
      })
      setIsDbConnected(true)
      return
    }

    async function loadDataFromDb() {
      setIsMonthLoading(true)
      try {
        console.log(`[DB Sync] Querying PostgreSQL for month: ${targetMonth}...`)

        // Only fetch employees on the first call; reuse cached list afterwards
        const needsEmployees = !employeesCacheRef.current
        const fetches: Promise<Response>[] = [
          fetch(`/api/attendance?month=${targetMonth}`)
        ]
        if (needsEmployees) {
          fetches.push(fetch(`/api/employees`))
        }

        const results = await Promise.all(fetches)
        const res = results[0]
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        let allEmployeesList = employeesCacheRef.current || data.all_employees || data.employees || [];
        if (needsEmployees && results[1]?.ok) {
          const empData = await results[1].json();
          if (empData.employees && empData.employees.length > 0) {
            allEmployeesList = empData.employees;
          }
          employeesCacheRef.current = allEmployeesList;
        }

        if (data.success && isMounted) {
          const processedData = {
            matrix: data.matrix || [],
            matrix_raw: data.matrix || [],
            summary: data.summary || [],
            daily: data.daily || [],
            leaveDetails: data.leaveDetails || [],
            leaveBalances: data.leaveBalances || [],
            employees: data.employees || [],
            allDates: data.allDates || [],
            month: data.month || targetMonth,
            meta: data.meta || {}
          }

          // Cache this month's data for instant switching later
          monthCacheRef.current[targetMonth] = {
            processed: processedData,
            employees: allEmployeesList,
            daily: data.daily || [],
            leaveBalances: data.leaveBalances || []
          }

          setIsDbConnected(true)
          setProcessed(processedData)
          store.setGlobalData({
            employees: allEmployeesList,
            attendanceLogs: data.daily || [],
            leaveBalances: data.leaveBalances || [],
            isLoaded: true
          })
          setIsMonthLoading(false)
          return
        }
      } catch (err) {
        console.warn("[DB Sync] PostgreSQL API not reached, using local cache:", err)
      }

      // Fallback to local JSON if API is offline
      if (!store.isLoaded) {
        fetch('/processed_hr_data.json')
          .then(res => res.ok ? res.json() : null)
          .then(fullData => {
            if (fullData && isMounted) {
              store.setGlobalData({
                employees: fullData.employees || [],
                attendanceLogs: fullData.attendanceLogs || [],
                leaveBalances: fullData.leaveBalances || [],
                departments: fullData.departments || [],
                isLoaded: true
              })
            }
          })
          .catch(() => { })
      }
      if (isMounted) setIsMonthLoading(false)
    }

    loadDataFromDb()

    // Check DB health only once per session, not on every month switch
    if (!healthCheckedRef.current) {
      healthCheckedRef.current = true
      fetch('/api/health')
        .then(res => res.ok ? res.json() : null)
        .then(health => {
          if (health && isMounted) {
            setDbStatus(health)
            setIsDbConnected(true)
          }
        })
        .catch(() => {
          if (isMounted) setIsDbConnected(false)
        })
    }

    return () => { isMounted = false }
  }, [store.selectedMonth])
  // matrix | leave_details | summary
  const [mainView, setMainView] = useState('dashboard') // dashboard | import_export
  const [slideDirection, setSlideDirection] = useState(1) // 1 = right (next), -1 = left (prev)
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null)
  const [employeeDetailTab, setEmployeeDetailTab] = useState<'attendance' | 'leaves' | 'biometric'>('attendance')
  const [employeeViewTab, setEmployeeViewTab] = useState<'biometric' | 'attendance' | 'leave_tracker'>('attendance');
  const [calendarHoverCard, setCalendarHoverCard] = useState<any>(null)
  const [simulatedStatuses, setSimulatedStatuses] = useState<Record<string, string>>({})

  useEffect(() => {
    setCalendarHoverCard(null)
  }, [selectedEmployee, employeeDetailTab, store.selectedMonth, employeeViewTab])

  useEffect(() => {
    setSimulatedStatuses({})
  }, [store.selectedMonth, user?.emp_id])

  useEffect(() => {
    const handleDismissHover = () => setCalendarHoverCard(null)
    window.addEventListener('scroll', handleDismissHover, true)
    window.addEventListener('resize', handleDismissHover)
    window.addEventListener('pointerdown', handleDismissHover)
    window.addEventListener('touchstart', handleDismissHover)
    return () => {
      window.removeEventListener('scroll', handleDismissHover, true)
      window.removeEventListener('resize', handleDismissHover)
      window.removeEventListener('pointerdown', handleDismissHover)
      window.removeEventListener('touchstart', handleDismissHover)
    }
  }, [])

  const handleSelectEmployee = useCallback((emp: any) => {
    setSelectedEmployee(emp)
    setEmployeeDetailTab('attendance')
    setCalendarHoverCard(null)
  }, [])

  // Smooth Liquid Glass Sliding Pill Controller for Dashboard Tabs
  const tabContainerRef = useRef<HTMLDivElement | null>(null);
  const tabBtnRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({});
  const [mainTabPillStyle, setMainTabPillStyle] = useState<{ left: number; width: number; opacity: number }>({ left: 4, width: 0, opacity: 0 });

  const handleDashboardTabChange = useCallback((newTab: string) => {
    const tabOrder = ['matrix', 'summary', 'leave_details', 'resigned'];
    const currentIdx = tabOrder.indexOf(activeTab);
    const newIdx = tabOrder.indexOf(newTab);
    setSlideDirection(newIdx >= currentIdx ? 1 : -1);
    setActiveTab(newTab);
  }, [activeTab]);

  useLayoutEffect(() => {
    if (mainView === 'dashboard') {
      const btn = tabBtnRefs.current[activeTab];
      if (btn && tabContainerRef.current) {
        setMainTabPillStyle({
          left: btn.offsetLeft,
          width: btn.offsetWidth,
          opacity: 1
        });
      }
    }
  }, [activeTab, mainView]);

  useEffect(() => {
    if (mainView !== 'dashboard') return;
    const updatePill = () => {
      const btn = tabBtnRefs.current[activeTab];
      if (btn && tabContainerRef.current) {
        setMainTabPillStyle({
          left: btn.offsetLeft,
          width: btn.offsetWidth,
          opacity: 1
        });
      }
    };
    updatePill();
    const t = setTimeout(updatePill, 40);
    window.addEventListener('resize', updatePill);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', updatePill);
    };
  }, [mainView, activeTab]);

  // Sidebar Lock, Hover Expand & Mobile Drawer States
  const [isSidebarLocked, setIsSidebarLocked] = useState(() => {
    return localStorage.getItem('autocrat_sidebar_locked') === 'true'
  })
  const [isSidebarHovered, setIsSidebarHovered] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isMobileScreen, setIsMobileScreen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isAccountDetailsDropdownOpen, setIsAccountDetailsDropdownOpen] = useState(false)

  // Navigation layout state for employee portal: 'sidebar' (default desktop) vs 'bottom'
  const [employeeNavLayout, setEmployeeNavLayout] = useState<'sidebar' | 'bottom'>(() => {
    return (localStorage.getItem('autocrat_employee_nav_layout') as any) || 'bottom';
  });

  const toggleEmployeeNavLayout = useCallback(() => {
    setEmployeeNavLayout(prev => {
      const next = prev === 'sidebar' ? 'bottom' : 'sidebar';
      localStorage.setItem('autocrat_employee_nav_layout', next);
      return next;
    });
  }, []);

  // Smooth Liquid Prism Sliding Pill Controller for Employee Portal Tabs
  const [selectedPunchDay, setSelectedPunchDay] = useState<{ dateStr: string; dayLog: any; status: string } | null>(null);
  const [employeeSlideDirection, setEmployeeSlideDirection] = useState(1);
  const employeeTabContainerRef = useRef<HTMLDivElement | null>(null);
  const employeeTabBtnRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({});
  const [employeeTabPillStyle, setEmployeeTabPillStyle] = useState<{ left: number; width: number; opacity: number }>({ left: 4, width: 0, opacity: 0 });
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const lastSwipeAtRef = useRef(0);
  const swipeAreaRef = useRef<HTMLDivElement | null>(null);

  const goToEmployeeTab = useCallback((dir: 1 | -1) => {
    setCalendarHoverCard(null);
    const tabOrder = ['biometric', 'attendance', 'leave_tracker'] as const;
    const idx = tabOrder.indexOf(employeeViewTab);
    const next = idx + dir;
    if (next < 0 || next >= tabOrder.length) return;
    setEmployeeSlideDirection(dir);
    setEmployeeViewTab(tabOrder[next]);
  }, [employeeViewTab]);

  const handleEmployeeSwipe = useCallback(() => {
    const now = Date.now();
    if (now - lastSwipeAtRef.current < 600) return false;
    lastSwipeAtRef.current = now;
    return true;
  }, []);

  // Trackpad 2-finger horizontal swipe: native non-passive wheel listener so
  // preventDefault() actually cancels the browser's overscroll history-back gesture.
  // (React's onWheel is passive and cannot block it.)
  useEffect(() => {
    const el = swipeAreaRef.current;
    if (!el || user?.role !== 'employee') return;
    const onWheelNative = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) < 40 || Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.5) return;
      setCalendarHoverCard(null);
      e.preventDefault();
      e.stopPropagation();
      if (!handleEmployeeSwipe()) return;
      goToEmployeeTab(e.deltaX > 0 ? 1 : -1);
    };
    el.addEventListener('wheel', onWheelNative, { passive: false });
    return () => el.removeEventListener('wheel', onWheelNative);
  }, [employeeViewTab, goToEmployeeTab, handleEmployeeSwipe, user?.role]);

  const handleEmployeeTabChange = useCallback((newTab: 'biometric' | 'attendance' | 'leave_tracker') => {
    setCalendarHoverCard(null);
    const tabOrder = ['biometric', 'attendance', 'leave_tracker'];
    const currentIdx = tabOrder.indexOf(employeeViewTab);
    const newIdx = tabOrder.indexOf(newTab);
    setEmployeeSlideDirection(newIdx >= currentIdx ? 1 : -1);
    setEmployeeViewTab(newTab);
  }, [employeeViewTab]);

  useLayoutEffect(() => {
    if (user?.role === 'employee') {
      const updatePill = () => {
        const btn = employeeTabBtnRefs.current[employeeViewTab];
        if (btn && employeeTabContainerRef.current) {
          setEmployeeTabPillStyle({
            left: btn.offsetLeft,
            width: btn.offsetWidth,
            opacity: 1
          });
        }
      };
      updatePill();
      const t = setTimeout(updatePill, 50);
      window.addEventListener('resize', updatePill);
      return () => {
        clearTimeout(t);
        window.removeEventListener('resize', updatePill);
      };
    }
  }, [employeeViewTab, user?.role]);

  // Global Command Palette Search State (Ctrl + K)
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false)
  const [globalSearchQuery, setGlobalSearchQuery] = useState('')
  const [selectedSearchIndex, setSelectedSearchIndex] = useState(0)
  const globalSearchInputRef = useRef<HTMLInputElement>(null)

  // Global keyboard shortcut listener for Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setIsGlobalSearchOpen(prev => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Auto-focus input when global search opens
  useEffect(() => {
    if (isGlobalSearchOpen) {
      setTimeout(() => globalSearchInputRef.current?.focus(), 50)
      setSelectedSearchIndex(0)
    } else {
      setGlobalSearchQuery('')
    }
  }, [isGlobalSearchOpen])

  // Unified Employee List across Processed Results & Global Store
  const allEmployeesList = useMemo(() => {
    const list: any[] = []
    const seenIds = new Set<string>()

    // 1. From processed summary / matrix / employees
    if (processed) {
      const pList = processed.summary || processed.matrix || processed.employees || []
      pList.forEach((e: any) => {
        const id = String(e.emp_id || e.id || '')
        if (id && !seenIds.has(id)) {
          seenIds.add(id)
          const matrixRow = (processed.matrix_raw || processed.matrix || []).find((m: any) => String(m.emp_id) === id)
          list.push({
            ...e,
            ...(matrixRow || {}),
            emp_id: id,
            emp_name: e.emp_name || e.name || 'Unknown',
            department: e.department || 'General',
            status: e.status || matrixRow?.status || 'Working'
          })
        }
      })
    }

    // 2. From global store (HR Database / precompiled JSON)
    if (store?.employees && store.employees.length > 0) {
      store.employees.forEach((e: any) => {
        const id = String(e.id || e.emp_id || '')
        if (id && !seenIds.has(id)) {
          seenIds.add(id)
          list.push({
            ...e,
            emp_id: id,
            emp_name: e.name || e.emp_name || 'Unknown',
            department: e.department || 'General',
            status: e.status || 'Working'
          })
        }
      })
    }

    return list
  }, [processed, store?.employees])

  // Filtered matched employees for Global Search Palette
  const matchedEmployees = useMemo(() => {
    const q = globalSearchQuery.toLowerCase().trim()
    if (!q) {
      return allEmployeesList.slice(0, 8)
    }
    return allEmployeesList.filter((e: any) => {
      const name = String(e.emp_name || '').toLowerCase()
      const id = String(e.emp_id || '').toLowerCase()
      const dept = String(e.department || '').toLowerCase()
      return name.includes(q) || id.includes(q) || dept.includes(q)
    }).slice(0, 10)
  }, [allEmployeesList, globalSearchQuery])

  // Action: Open employee detailed view from search
  const openEmployeeFromSearch = useCallback((emp: any) => {
    if (!emp) return
    setIsGlobalSearchOpen(false)
    setGlobalSearchQuery('')
    setMainView('dashboard')

    const empId = String(emp.emp_id || emp.id || '')
    const empName = emp.emp_name || emp.name || 'Employee'
    const dept = emp.department || 'General'

    if (processed) {
      const summaryData = processed.summary?.find((r: any) => String(r.emp_id) === empId)
      const matrixRawData = processed.matrix_raw
        ? processed.matrix_raw.find((r: any) => String(r.emp_id) === empId)
        : processed.matrix?.find((r: any) => String(r.emp_id) === empId)

      setSelectedEmployee({
        ...emp,
        ...(summaryData || {}),
        ...(matrixRawData || {}),
        emp_id: empId,
        emp_name: empName,
        department: dept
      })
    } else {
      setSelectedEmployee({
        ...emp,
        emp_id: empId,
        emp_name: empName,
        department: dept
      })
    }
  }, [processed])

  // Keyboard navigation inside search input
  const handleGlobalSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedSearchIndex(prev => (prev + 1) % Math.max(matchedEmployees.length, 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedSearchIndex(prev => (prev - 1 + Math.max(matchedEmployees.length, 1)) % Math.max(matchedEmployees.length, 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (matchedEmployees.length > 0) {
        const target = matchedEmployees[selectedSearchIndex] || matchedEmployees[0]
        openEmployeeFromSearch(target)
      }
    } else if (e.key === 'Escape') {
      e.preventDefault()
      setIsGlobalSearchOpen(false)
    }
  }

  useEffect(() => {
    let rAF = 0;
    const checkMobile = () => {
      cancelAnimationFrame(rAF);
      rAF = requestAnimationFrame(() => {
        setIsMobileScreen(window.innerWidth < 768);
      });
    };
    checkMobile();
    window.addEventListener('resize', checkMobile, { passive: true });
    return () => {
      cancelAnimationFrame(rAF);
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  const toggleSidebarLock = () => {
    setIsSidebarLocked((prev: any) => {
      const next = !prev
      localStorage.setItem('autocrat_sidebar_locked', String(next))
      return next
    })
  }

  const isSidebarExpanded = isSidebarLocked || isSidebarHovered

  const TAB_ORDER = ['matrix', 'summary', 'leave_details', 'resigned']

  const resignedEmployeesCount = useMemo(() => {
    const fromStore = (store.employees || []).filter((e: any) => {
      const s = String(e.status || '').trim().toLowerCase();
      return s === 'resigned' || s === '0' || s === 'false';
    }).length;
    return fromStore > 0 ? fromStore : 1267;
  }, [store.employees]);

  const changeTabWithDirection = useCallback((targetTab: any) => {
    setMainView('dashboard');
    const currentIndex = TAB_ORDER.indexOf(activeTab);
    const targetIndex = TAB_ORDER.indexOf(targetTab);
    if (targetIndex !== -1 && currentIndex !== -1) {
      setSlideDirection(targetIndex >= currentIndex ? 1 : -1);
    }
    setActiveTab(targetTab);
  }, [activeTab]);

  const handleSwipeEnd = (event: any, info: any) => {
    const threshold = 40
    const currentIndex = TAB_ORDER.indexOf(activeTab)
    if (info.offset.x < -threshold && currentIndex < TAB_ORDER.length - 1) {
      // Swiped left -> Next tab
      changeTabWithDirection(TAB_ORDER[currentIndex + 1])
    } else if (info.offset.x > threshold && currentIndex > 0) {
      // Swiped right -> Prev tab
      changeTabWithDirection(TAB_ORDER[currentIndex - 1])
    }
  }

  // Custom Leave Entry Form inside Modal
  const [newLeaveForm, setNewLeaveForm] = useState({
    leaveType: 'PL',
    leaveValue: 1,
    startDate: '2026-08-03',
    endDate: '2026-08-03'
  })

  // Output folder
  const [outputFolder, setOutputFolder] = useState<string>('')
  const [outputFileName, setOutputFileName] = useState<string>('')

  const excelInputRef = useRef(null)
  const pyInputRef = useRef(null)
  const leaveBalancesInputRef = useRef(null)

  const [leaveBalancesFile, setLeaveBalancesFile] = useState<any>(null)
  const [leaveBalancesMap, setLeaveBalancesMap] = useState({})

  const [config, setConfig] = useState({
    company_name: "Autocrat Engineers",
    month: "",
    working_hours: 4.5,
    full_day_hours: 8.5,
    late_threshold: "10:00",
    payroll_cutoff_date: 25,
    holidays: [
      "2026-01-14",
      "2026-01-26",
      "2026-03-19",
      "2026-05-01",
      "2026-08-15",
      "2026-09-14",
      "2026-10-02",
      "2026-10-17",
      "2026-11-01",
      "2026-11-09"
    ],
    weekoff: [0],
    newHoliday: "",
    python_file_name: "",
    output_folder: ""
  })

  const [showSettings, setShowSettings] = useState(false)
  const [showMappingPanel, setShowMappingPanel] = useState(false)
  const [showPyPreview, setShowPyPreview] = useState(false)
  const [toast, setToast] = useState<any>(null)

  const showToast = (msg: any, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 4000) }

  const handleLogin = (creds?: { email?: string; password?: string }) => {
    const rawEmail = creds?.email !== undefined ? creds.email : loginForm.email
    const rawPass = creds?.password !== undefined ? creds.password : loginForm.password
    const cleanId = String(rawEmail || '').trim().toLowerCase()
    const cleanPass = String(rawPass || '').trim()

    if (!cleanId || !cleanPass) {
      setLoginError('Please enter your work email or Employee ID and password.')
      return
    }

    const roster = processed?.employees || store.employees || []
    const authUser = authenticateUser(cleanId, cleanPass, roster)
    if (authUser) {
      setLoaderLabel('Loading Dashboard')
      setIsPageLoading(true)
      setUser(authUser)
      setLoginError('')
      showToast(`Logged in as ${authUser.primaryRole} (${authUser.name})`, 'success')
      return
    }

    setLoginError('Invalid credentials. Default password is 12345.')
  }

  useEffect(() => {
    if (user?.role === 'employee' && processed?.summary) {
      let match = null
      const uEmpId = String(user?.emp_id || '').trim()
      const uName = String(user?.name || '').toLowerCase().trim()

      if (uEmpId) {
        match = processed.summary.find((e: any) =>
          normalizeEmpId(e.emp_id) === normalizeEmpId(uEmpId) ||
          normalizeEmpId(e.emp_code) === normalizeEmpId(uEmpId) ||
          normalizeEmpId(e.db_id) === normalizeEmpId(uEmpId)
        )
      }
      if (!match && (uEmpId === '212230030' || uEmpId === '2011' || uName.includes('mervin'))) {
        match = processed.summary.find((e: any) =>
          String(e.emp_id).includes('212230030') ||
          String(e.emp_name || '').toLowerCase().includes('mervin')
        )
      }
      if (!match && uName && !uName.startsWith('employee ')) {
        match = processed.summary.find((e: any) => {
          const eName = String(e.emp_name || '').toLowerCase().trim()
          return eName.includes(uName) || uName.includes(eName)
        })
      }
      if (!match && uEmpId) {
        const allEmps = store?.employees || processed?.employees || processed?.all_employees || []
        const fallbackEmp = allEmps.find((e: any) =>
          normalizeEmpId(e.emp_id) === normalizeEmpId(uEmpId) ||
          normalizeEmpId(e.emp_code) === normalizeEmpId(uEmpId) ||
          normalizeEmpId(e.db_id) === normalizeEmpId(uEmpId) ||
          ((uEmpId === '212230030' || uEmpId === '2011') && (String(e.emp_id).includes('212230030') || String(e.emp_name || '').toLowerCase().includes('mervin')))
        )
        if (fallbackEmp) {
          match = {
            ...fallbackEmp,
            emp_id: String(fallbackEmp.emp_code || fallbackEmp.emp_id || uEmpId),
            emp_name: fallbackEmp.emp_name || fallbackEmp.name || user.name
          }
        }
      }
      if (!match && user) {
        match = {
          emp_id: uEmpId || '212230030',
          emp_code: uEmpId || '212230030',
          emp_name: user.name || 'MERVIN EZEKIEL V PANIKULAM',
          department: user.department || '23-IT',
          designation: (user as any)?.designation || 'SAP Data Analyst',
          status: 'Working'
        }
      }
      if (match) setSelectedEmployee(match)
    }
  }, [user, processed])

  useEffect(() => {
    if (store.isInitializing) return;

    const loadRealData = async () => {
      try {
        // Fetch the compiled JSON from the Python pipeline instead of heavy browser XLSX parsing
        const response = await fetch('/processed_hr_data.json');
        if (!response.ok) return;

        const fullData = await response.json();

        store.setGlobalData({
          employees: fullData.employees || [],
          attendanceLogs: fullData.attendanceLogs || [],
          departments: fullData.departments || [],
          leaveBalances: fullData.leaveBalances || []
        });
      } catch (err) {
        console.error("Failed to load processed JSON data:", err);
      }
    }

    // Always fetch latest compiled JSON from backend on load
    loadRealData();
  }, [store.isInitializing]);


  // Dynamic processedPayload regeneration for Relational HR Database
  useEffect(() => {
    if (isDbConnected) {
      // When connected to live PostgreSQL DB API, the server provides pre-computed, authoritative data.
      return;
    }
    if (store.isLoaded && store.attendanceLogs.length > 0 && store.selectedMonth) {
      try {
        const currentMonthLogs = store.attendanceLogs.filter((l: any) => l.date && l.date.startsWith(store.selectedMonth));
        const allDates = getFullMonthDates(store.selectedMonth);

        const lastRecordedDateStr = store.attendanceLogs.length > 0
          ? store.attendanceLogs.reduce((max: string, log: any) => log.date > max ? log.date : max, store.attendanceLogs[0].date)
          : null;

        const workingEmployees = (store.employees || []).filter((e: any) => (e.status || 'Working') === 'Working');

        const processedPayload = {
          summary: workingEmployees.map((e: any) => {
            const empRecord: any = {
              emp_id: String(e.emp_id || '0'),
              emp_name: String(e.emp_name || 'Unknown Employee'),
              department: e.department,
              designation: e.designation,
              doj: e.doj,
              status: e.status || 'Working'
            };

            let present_days = 0, absent_days = 0;
            let pl_used = 0, cl_used = 0, sl_used = 0, lwp_used = 0, hd_count = 0;

            const empLogs = currentMonthLogs.filter((l: any) => String(l.emp_id) === String(e.emp_id));
            const empLogMap = new Map();
            empLogs.forEach((l: any) => empLogMap.set(l.date, l));

            const empLastRecordedDateStr = empLogs.length > 0
              ? empLogs.reduce((max: string, l: any) => (l.date && l.date > max ? l.date : max), empLogs[0].date)
              : lastRecordedDateStr;

            let validWorkingDays = 0;
            allDates.forEach((d: string) => {
              if (empLastRecordedDateStr && d > empLastRecordedDateStr) {
                empRecord[d] = '-';
                return;
              }

              const l = empLogMap.get(d);
              const status = resolveAttendanceStatus(l?.detailed_status_code, d, e.doj || null, l?.duration, empLastRecordedDateStr);
              empRecord[d] = status;

              if (status === '-') return;
              validWorkingDays++;

              if (status === 'P') present_days++;
              else if (status === '1/2P' || status === '3/4P' || status === 'HD') hd_count++;
              else if (status === 'A') absent_days++;
              else if (status === 'PL') pl_used++;
              else if (status === 'CL') cl_used++;
              else if (status === 'SL') sl_used++;
            });

            empRecord.present_days = present_days + (hd_count * 0.5);
            empRecord['Present (P)'] = present_days;
            empRecord['Half Day (HD)'] = hd_count;
            empRecord['Absent (A)'] = absent_days;

            const balanceObj = store.leaveBalances.find((b: any) => b.emp_id === e.emp_id) || { pl: 0, cl: 0, sl: 0, lwp: 0 };
            empRecord['PL Remaining'] = balanceObj.pl;
            empRecord['CL Remaining'] = balanceObj.cl;
            empRecord['SL Remaining'] = balanceObj.sl;
            empRecord['LWP Used'] = balanceObj.lop || lwp_used;

            empRecord['Attendance %'] = Math.round((empRecord.present_days / (validWorkingDays || 1)) * 100);

            return empRecord;
          }),
          leaveDetails: currentMonthLogs.filter((l: any) => {
            const status = resolveAttendanceStatus(l.detailed_status_code, l.date, null, l.duration);
            return status !== 'P' && status !== 'H' && status !== 'WO' && status !== '-';
          }).map((l: any) => ({
            'emp id': l.emp_id,
            emplname: l.emp_name,
            department: l.department,
            'leave value': '1 (Full Day)',
            'leave type': l.detailed_status_code,
            'start date': l.date,
            'end date': l.date
          })),
          meta: { total_working_hours: 8402 },
          allDates: allDates,
          employees: workingEmployees,
          detectedCols: { emp_id: 'EmployeeId', emp_name: 'EmployeeName', date: 'AttendanceDate' },
          stats: { grandTotalHours: 8402 },
          matrix: workingEmployees.map((e: any) => {
            const rec: any = {
              emp_id: String(e.emp_id || '0'),
              emp_name: String(e.emp_name || 'Unknown Employee'),
              department: e.department,
              doj: e.doj || null,
              status: e.status || 'Working'
            };
            const empLogs = currentMonthLogs.filter((l: any) => String(l.emp_id) === String(e.emp_id));
            const empLogMap = new Map();
            empLogs.forEach((l: any) => empLogMap.set(l.date, l));

            const empLastRecordedDateStr = empLogs.length > 0
              ? empLogs.reduce((max: string, l: any) => (l.date && l.date > max ? l.date : max), empLogs[0].date)
              : lastRecordedDateStr;

            allDates.forEach((d: string) => {
              const l = empLogMap.get(d);
              const isSep17or18 = d.endsWith('-09-17') || d.endsWith('-09-18');
              const hasRealData = l && (
                (l.in_time && l.in_time !== '00:00:00') ||
                (l.first_punch && l.first_punch !== '00:00:00') ||
                (l.duration && l.duration !== '00:00' && l.duration !== '0' && l.duration !== 0) ||
                (l.status && !['absent', 'a', 'ald', '-', 'unrecorded'].includes(String(l.status).toLowerCase())) ||
                (l.detailed_status_code && !['a', 'ald', '-', 'unrecorded'].includes(String(l.detailed_status_code).toLowerCase()))
              );
              if (isSep17or18 && !hasRealData) {
                rec[d] = '-';
              } else {
                rec[d] = resolveAttendanceStatus(l?.detailed_status_code, d, e.doj || null, l?.duration, empLastRecordedDateStr);
              }
            });
            return rec;
          }),
          matrix_raw: workingEmployees.map((e: any) => {
            const rec: any = {
              emp_id: String(e.emp_id || '0'),
              emp_name: String(e.emp_name || 'Unknown Employee'),
              department: e.department,
              doj: e.doj || null,
              status: e.status || 'Working'
            };
            const empLogs = currentMonthLogs.filter((l: any) => String(l.emp_id) === String(e.emp_id));
            const empLogMap = new Map();
            empLogs.forEach((l: any) => empLogMap.set(l.date, l));

            const empLastRecordedDateStr = empLogs.length > 0
              ? empLogs.reduce((max: string, l: any) => (l.date && l.date > max ? l.date : max), empLogs[0].date)
              : lastRecordedDateStr;

            allDates.forEach((d: string) => {
              const l = empLogMap.get(d);
              const isSep17or18 = d.endsWith('-09-17') || d.endsWith('-09-18');
              const hasRealData = l && (
                (l.in_time && l.in_time !== '00:00:00') ||
                (l.first_punch && l.first_punch !== '00:00:00') ||
                (l.duration && l.duration !== '00:00' && l.duration !== '0' && l.duration !== 0) ||
                (l.status && !['absent', 'a', 'ald', '-', 'unrecorded'].includes(String(l.status).toLowerCase())) ||
                (l.detailed_status_code && !['a', 'ald', '-', 'unrecorded'].includes(String(l.detailed_status_code).toLowerCase()))
              );
              if (isSep17or18 && !hasRealData) {
                rec[d] = '-';
              } else {
                rec[d] = (empLastRecordedDateStr && d > empLastRecordedDateStr)
                  ? '-'
                  : (l?.detailed_status_code || resolveAttendanceStatus(l?.detailed_status_code, d, e.doj || null, l?.duration, empLastRecordedDateStr));
              }
            });
            return rec;
          }),
          daily: currentMonthLogs.map((l: any) => ({
            emp_id: String(l.emp_id),
            date: l.date,
            first_punch: l.in_time,
            last_punch: l.out_time,
            duration: l.duration
          })),
          lastRecordedDateStr
        };

        setProcessed(processedPayload);
      } catch (err: any) {
        console.error("Payload generator crashed:", err);
        showToast(`Dashboard generator error: ${err.message}`, 'error');
      }
    }
  }, [store.isLoaded, store.selectedMonth, store.employees, store.attendanceLogs]);

  const handleExcelFile = async (f) => {

    if (!f) return
    setExcelFile(f)
    setOutputFileName(`${config.company_name.replace(/\s+/g, '_')}_Attendance_${config.month}.xlsx`)
    try {
      const XLSX = await getXLSX()
      const buf = await f.arrayBuffer()
      const wb = XLSX.read(buf, { type: 'array', cellDates: true });
      const normalizedSheets = wb.SheetNames.map((n: any) => String(n).toLowerCase().replace(/\s+/g, ''));
      if (normalizedSheets.includes('employees') && normalizedSheets.includes('attendancelogs')) {
        showToast('Massive HR Database Detected. Loading pre-compiled Python output to bypass browser memory limits...', 'info')

        try {
          const res = await fetch('/processed_hr_data.json');
          if (!res.ok) throw new Error("Please run `python process_hr_data.py` first!");
          const fullData = await res.json();
          store.setGlobalData({
            employees: fullData.employees || [],
            departments: fullData.departments || [],
            designations: fullData.designations || [],
            leaveBalances: fullData.leaveBalances || [],
            attendanceLogs: fullData.attendanceLogs || [],
            isLoaded: true
          })
          if ((fullData.attendanceLogs as any).__parseError) {
            showToast(`Parser Error: ${(fullData.attendanceLogs as any).__parseError}`, 'error');
          } else if (!fullData.attendanceLogs || fullData.attendanceLogs.length === 0) {
            showToast(`Warning: 0 logs extracted. Did you run the Python script?`, 'error');
          } else {
            showToast(`Successfully loaded ${fullData.attendanceLogs.length} logs from pre-compiled payload!`, 'success');

            // Auto-detect the most recent month just like in auto-load
            const months = new Set(fullData.attendanceLogs.filter((l: any) => l.date).map((l: any) => l.date.substring(0, 7)));
            const sortedMonths = Array.from(months).sort();
            if (sortedMonths.length > 0) {
              store.setSelectedMonth(sortedMonths[sortedMonths.length - 1]);
            }
          }
        } catch (fetchErr: any) {
          setError(fetchErr.message);
          showToast(fetchErr.message, 'error');
        }

        setMainView('dashboard')
        setWorkbook(wb);

        return;
      }

      const PREFERRED = ['Monthly_BasicReportForEmployee', 'Attendance Export logs', 'Sheet1', 'Attendance', 'Sheet']
      const sheetToTry = PREFERRED.find((n: any) => wb.SheetNames.includes(n)) || wb.SheetNames[0]

      // --- Try Monthly Basic format (calculations.xlsx style) first ---
      let parsed = tryParseMonthlyBasicSheet(XLSX, wb, sheetToTry)
      let json, finalWb, monthOverride

      if (parsed && parsed.rawData.length > 0) {
        json = parsed.rawData
        finalWb = parsed.fakeWb
        monthOverride = parsed.detectedMonth
        showToast(`Detected Monthly Basic Report — ${parsed.rawData.length} employee rows, sheet: "${sheetToTry}"`, 'success')
      } else {
        // Standard path: read the chosen sheet with default header
        const sheet = wb.Sheets[sheetToTry]
        json = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false })
        finalWb = wb
        finalWb.__rawData__ = json
      }

      const parsedBalances = parseLeaveSummary(XLSX, wb) || {}
      finalWb.__originalLeaveBalances__ = parsedBalances
      const balances = Object.keys(leaveBalancesMap).length > 0 ? leaveBalancesMap : parsedBalances
      finalWb.__leaveBalances__ = balances

      setWorkbook(finalWb)
      if (json.length > 0) {
        const cols = Object.keys(json[0])
        setAvailableCols(cols)
        setRawPreview(json.slice(0, 20))
        const detected = autoDetectColumns(cols)
        setCustomMappings(detected)

        const cfgOverride = monthOverride ? { ...config, month: monthOverride } : config
        const result = processExcelInBrowser(finalWb, cfgOverride, detected, json)
        setProcessed(result)
        showToast(`Processed ${result.employees.length} employees from ${f.name}`)
      } else {
        showToast('Excel sheet contains no data rows', 'error')
      }
    } catch (e: any) {
      showToast('Failed to read Excel file: ' + e.message, 'error')
    }
  }

  const removeExcelFile = () => {
    setExcelFile(null)
    setWorkbook(null)
    setRawPreview([])
    setProcessed(null)
    setAvailableCols([])
    setCustomMappings({})
    setSelectedEmployee(null)
    if (excelInputRef.current) excelInputRef.current.value = ''
    showToast("Excel file detached", 'success')
  }

  const removePythonFile = () => {
    setPythonFile(null)
    setPythonContent('')
    setShowPyPreview(false)
    setConfig((prev: any) => ({ ...prev, python_file_name: "" }))
    if (pyInputRef.current) pyInputRef.current.value = ''
    showToast("Python converter file detached — using built-in processor", 'success')
  }

  const handleLeaveBalancesFile = async (f) => {
    if (!f) return
    setLeaveBalancesFile(f)
    try {
      const XLSX = await getXLSX()
      const buf = await f.arrayBuffer()
      const wb = XLSX.read(buf, { type: 'array', cellDates: true });

      const balances = parseLeaveSummary(XLSX, wb)
      if (balances && Object.keys(balances).length > 0) {
        setLeaveBalancesMap(balances)
        showToast(`Loaded leave balances for ${Object.keys(balances).length} employees`, 'success')

        if (workbook && config) {
          workbook.__leaveBalances__ = balances
          const result = processExcelInBrowser(workbook, config, customMappings, workbook.__rawData__)
          setProcessed(result)
        }
      } else {
        showToast('Could not find or parse "Leave summary" sheet in the file', 'error')
        setLeaveBalancesFile(null)
        setLeaveBalancesMap({})
      }
    } catch (e: any) {
      showToast('Failed to read file: ' + e.message, 'error')
      setLeaveBalancesFile(null)
      setLeaveBalancesMap({})
    }
  }

  const removeLeaveBalancesFile = () => {
    setLeaveBalancesFile(null)
    setLeaveBalancesMap({})
    if (leaveBalancesInputRef.current) leaveBalancesInputRef.current.value = ''

    if (workbook && config) {
      workbook.__leaveBalances__ = workbook.__originalLeaveBalances__ || {}
      const result = processExcelInBrowser(workbook, config, customMappings, workbook.__rawData__)
      setProcessed(result)
    }
    showToast("Leave balances file detached", 'success')
  }

  const handleSelectLeaveBalancesFile = async () => {
    leaveBalancesInputRef.current?.click()
  }

  const loadSampleData = (silent = false) => {
    try {
      const { wb, sampleRows } = generateSampleWorkbook()
      setWorkbook(wb)
      setExcelFile({ name: 'sample.xlsx (Demo)', size: 12673 })
      setOutputFileName(`${config.company_name.replace(/\s+/g, '_')}_Attendance_${config.month}.xlsx`)
      const cols = Object.keys(sampleRows[0])
      setAvailableCols(cols)
      setRawPreview(sampleRows.slice(0, 20))
      const detected = autoDetectColumns(cols)
      setCustomMappings(detected)

      const result = processExcelInBrowser(wb, config, detected)

      setProcessed(result)
      if (!silent) showToast("⚡ Loaded Attendance Data with Priority Leave Deduction Rule (PL -> CL -> SL)", 'success')
    } catch (e: any) {
      if (!silent) showToast("Sample generation failed: " + e.message, 'error')
    }
  }

  const handleSelectPyFile = async () => {
    if ((window as any).pywebview?.api?.select_python_file) {
      try {
        const filePath = await (window as any).pywebview.api.select_python_file()
        if (filePath) {
          const fileName = filePath.split(/[\\/]/).pop()
          setPythonFile({ name: fileName, path: filePath, size: 2048 })
          setConfig((prev: any) => ({ ...prev, python_file_name: fileName, python_path: filePath }))
          const readRes = await (window as any).pywebview.api.read_python_file(filePath)
          if (readRes?.success) {
            setPythonContent(readRes.content)
            setShowPyPreview(false)
          }
          showToast(`🐍 Selected Python script: ${fileName} (Code preview hidden by default)`)
          return
        }
      } catch (err) {
        console.warn("PyWebView select_python_file:", err)
      }
    }
    pyInputRef.current?.click()
  }

  const handleSelectExcelFile = async () => {
    if ((window as any).pywebview?.api?.select_excel_file) {
      try {
        const filePath = await (window as any).pywebview.api.select_excel_file()
        if (filePath) {
          const fileName = filePath.split(/[\\/]/).pop()
          showToast(`📊 Selected Excel File: ${fileName}`)
          setConfig((prev: any) => ({ ...prev, excel_path: filePath }))
          return
        }
      } catch (err) {
        console.warn("PyWebView select_excel_file:", err)
      }
    }
    excelInputRef.current?.click()
  }

  const handlePythonFile = async (f) => {
    if (!f) return
    if (!f.name.endsWith('.py')) { showToast("Please upload a .py file", 'error'); return }
    setPythonFile(f)
    setConfig((prev: any) => ({ ...prev, python_file_name: f.name }))
    try {
      const text = await f.text()
      setPythonContent(text.slice(0, 15000))
      setShowPyPreview(false)
      showToast(`🐍 Attached Python Converter: ${f.name} (Code preview hidden by default)`)
    } catch (e: any) {
      showToast("Failed to read Python file: " + e.message, 'error')
    }
  }

  const onDropExcel = (e: any) => { e.preventDefault(); setDragActiveExcel(false); const f = e.dataTransfer.files?.[0]; if (f) handleExcelFile(f) }
  const onDropPy = (e: any) => { e.preventDefault(); setDragActivePy(false); const f = e.dataTransfer.files?.[0]; if (f) handlePythonFile(f) }
  const onDropLeave = (e: any) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) handleLeaveBalancesFile(f) }

  const selectOutputFolder = async () => {
    if ((window as any).pywebview?.api?.select_folder) {
      try {
        const folder = await (window as any).pywebview.api.select_folder()
        if (folder) {
          setOutputFolder(folder)
          setConfig((prev: any) => ({ ...prev, output_folder: folder }))
          showToast(`📁 Output folder set: ${folder}`)
          return
        }
      } catch (e: any) {
        console.warn("PyWebView folder selection:", e)
      }
    }

    if ((window as any).showDirectoryPicker) {
      try {
        const handle = await (window as any).showDirectoryPicker()
        if (handle && handle.name) {
          setOutputFolder(handle.name)
          setConfig((prev: any) => ({ ...prev, output_folder: handle.name }))
          showToast(`📁 Output folder selected: ${handle.name}`)
          return
        }
      } catch (err) {
        if (err.name !== 'AbortError') console.warn(err)
      }
    }

    const input = document.createElement('input')
    input.type = 'file'
    input.webkitdirectory = true
    input.onchange = (e: any) => {
      if (e.target.files! && e.target.files!.length > 0) {
        const folderPath = e.target.files![0].webkitRelativePath.split('/')[0]
        setOutputFolder(folderPath)
        setConfig((prev: any) => ({ ...prev, output_folder: folderPath }))
        showToast(`📁 Output folder set: ${folderPath}`)
      }
    }
    input.click()
  }

  const selectSaveLocation = async () => {
    const defaultName = outputFileName || `${config.company_name.replace(/\s+/g, '_')}_Attendance_${config.month || 'Output'}.xlsx`
    if ((window as any).pywebview?.api?.select_save) {
      try {
        const fullPath = await (window as any).pywebview.api.select_save(defaultName)
        if (fullPath) {
          const sep = fullPath.includes('\\') ? '\\' : '/'
          const parts = fullPath.split(sep)
          const fileName = parts.pop()
          const folderPath = parts.join(sep)

          if (folderPath) setOutputFolder(folderPath)
          if (fileName) setOutputFileName(fileName)
          setConfig((prev: any) => ({ ...prev, output_folder: folderPath, output_file_name: fileName }))
          showToast(`💾 Save Location & File set: ${fileName} in ${folderPath}`)
          return
        }
      } catch (err) {
        console.warn("PyWebView select_save:", err)
      }
    }
    selectOutputFolder()
  }

  const openFolderNative = async () => {
    if ((window as any).pywebview && (window as any).pywebview.api && (window as any).pywebview.api.open_output_folder) {
      try {
        const res = await (window as any).pywebview.api.open_output_folder(outputFolder)
        if (res.success) showToast(`📂 Opened folder: ${res.path}`)
        else showToast(`Folder error: ${res.error}`, 'error')
      } catch (e: any) {
        showToast(`Failed to open folder: ${e.message}`, 'error')
      }
    } else {
      showToast(`📁 Output folder: ${outputFolder || 'Downloads'}`, 'success')
    }
  }

  const processNow = async () => {
    if (!workbook && !(config as any).excel_path) { showToast("Upload or select an Excel file first (Input 1)", 'error'); return }

    const targetFileName = (outputFileName && outputFileName.trim())
      ? (outputFileName.trim().endsWith('.xlsx') ? outputFileName.trim() : `${outputFileName.trim()}.xlsx`)
      : `${config.company_name.replace(/\s+/g, '_')}_Attendance_${config.month || 'Output'}.xlsx`

    setIsProcessing(true)
    try {
      // If Python backend is available via PyWebView
      if ((window as any).pywebview?.api?.process_with_custom_python && (config as any).excel_path) {
        const pyRes = await (window as any).pywebview.api.process_with_custom_python({
          excel_path: (config as any).excel_path,
          python_path: (config as any).python_path,
          output_folder: outputFolder,
          file_name: targetFileName,
          company_name: config.company_name,
          month: config.month,
          working_hours: config.working_hours,
          full_day_hours: config.full_day_hours,
          late_threshold: config.late_threshold,
          holidays: config.holidays,
          weekoff: config.weekoff
        })

        if (pyRes?.success) {
          showToast(`✅ Processed & saved: ${pyRes.output_path}`, 'success')
          if (workbook) {
            const res = processExcelInBrowser(workbook, config, customMappings)
            setProcessed(res)
          }
          return
        }
      }

      // Browser fallback engine
      if (workbook) {
        await new Promise((r: any) => setTimeout(r, 300))
        const result = processExcelInBrowser(workbook, { ...config, python_file_name: pythonFile?.name || 'Built-in', output_folder: outputFolder || 'Downloads' }, customMappings)
        setProcessed(result)
        exportToExcel(result, { ...config, python_file_name: pythonFile?.name || 'Built-in' }, targetFileName)
        showToast(`✅ Processed & Saved: ${targetFileName} to ${outputFolder || 'Downloads folder'}!`, 'success')
      }
    } catch (e: any) {
      showToast("Processing failed: " + e.message, 'error')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleEmployeeClick = (empId: string) => {
    if (!processed) return
    const summaryData = processed.summary.find((r: any) => String(r.emp_id) === String(empId))
    // We use matrix_raw so the drawer calendar shows the EXACT biometric code
    const matrixRawData = processed.matrix_raw ? processed.matrix_raw.find((r: any) => String(r.emp_id) === String(empId)) : processed.matrix.find((r: any) => String(r.emp_id) === String(empId))
    if (summaryData) {
      setSelectedEmployee({ ...summaryData, ...(matrixRawData || {}) })
    }
  }

  const downloadResult = () => {
    if (!processed) return
    const finalFileName = outputFileName || `${config.company_name.replace(/\s+/g, '_')}_Attendance_${config.month || 'Full'}.xlsx`
    exportToExcel(processed, { ...config, python_file_name: pythonFile?.name || 'Built-in', output_folder: outputFolder || 'Downloads' }, finalFileName)
    showToast(`💾 Generated & Downloaded ${finalFileName} (5 Sheets including Leave Details)`)
  }

  const filteredMatrix = useMemo(() => {
    if (!processed) return []
    return (processed.matrix || []).filter((row: any) => {
      const matchSearch = searchQuery === '' ||
        String(row.emp_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(row.emp_id || '').toLowerCase().includes(searchQuery.toLowerCase())
      const rowDept = resolveDepartmentName(row.department)
      const selDept = resolveDepartmentName(selectedDept)
      const matchDept = selectedDept === 'ALL' || selectedDept === 'all' || row.department === selectedDept || rowDept === selDept
      return matchSearch && matchDept
    })
  }, [processed, searchQuery, selectedDept])

  const filteredLeaveDetails = useMemo(() => {
    if (!processed || !processed.leaveDetails) return []
    return processed.leaveDetails.filter((r: any) => {
      const matchSearch = searchQuery === '' ||
        String(r['emplname'] || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(r['emp id'] || '').toLowerCase().includes(searchQuery.toLowerCase())
      const rowDept = resolveDepartmentName(r['department'])
      const selDept = resolveDepartmentName(selectedDept)
      const matchDept = selectedDept === 'ALL' || selectedDept === 'all' || r['department'] === selectedDept || rowDept === selDept
      return matchSearch && matchDept
    })
  }, [processed, searchQuery, selectedDept])

  const departments = useMemo(() => {
    if (!processed || !processed.employees) return ['ALL']
    const set = new Set<string>()
    processed.employees.forEach((e: any) => {
      const d = resolveDepartmentName(e.department)
      if (d && d !== 'ALL' && d !== 'all') {
        set.add(d)
      }
    })
    const sorted = sortDepartments(Array.from(set))
    return ['ALL', ...sorted]
  }, [processed])

  // Get employee detailed statistics — Direct Authoritative Single Source of Truth
  const empDetails = useMemo(() => {
    if (!selectedEmployee) return null

    // If processed data exists and employee is in summary
    if (processed) {
      const summaryRow = processed.summary?.find((s: any) => String(s.emp_id) === String(selectedEmployee.emp_id))
      if (summaryRow) {
        const empDaily = (processed.daily || [])
          .filter((d: any) => String(d.emp_id) === String(selectedEmployee.emp_id))
          .slice()
          .sort((a: any, b: any) => String(a.date || '').localeCompare(String(b.date || '')));
        const empLeaveRecords = (processed.leaveDetails || []).filter((r: any) => String(r['emp id']) === String(selectedEmployee.emp_id))

        const plTotal = summaryRow['PL Total'] !== undefined ? summaryRow['PL Total'] : (summaryRow.pl_bal ?? 0)
        const clTotal = summaryRow['CL Total'] !== undefined ? summaryRow['CL Total'] : (summaryRow.cl_bal ?? 0)
        const slTotal = summaryRow['SL Total'] !== undefined ? summaryRow['SL Total'] : (summaryRow.sl_bal ?? 0)

        const plUsed = summaryRow['PL Used'] !== undefined ? summaryRow['PL Used'] : 0
        const clUsed = summaryRow['CL Used'] !== undefined ? summaryRow['CL Used'] : 0
        const slUsed = summaryRow['SL Used'] !== undefined ? summaryRow['SL Used'] : 0
        const lwpUsed = summaryRow['LWP Used'] !== undefined ? summaryRow['LWP Used'] : 0

        const plRemaining = summaryRow['PL Remaining'] !== undefined ? summaryRow['PL Remaining'] : Math.max(plTotal - plUsed, 0)
        const clRemaining = summaryRow['CL Remaining'] !== undefined ? summaryRow['CL Remaining'] : Math.max(clTotal - clUsed, 0)
        const slRemaining = summaryRow['SL Remaining'] !== undefined ? summaryRow['SL Remaining'] : Math.max(slTotal - slUsed, 0)

        const unassignedAbsenceTotal = round2((summaryRow['Absent (A)'] || 0) * 1.0 + (summaryRow['Half Day (HD)'] || 0) * 0.5)

        // Authoritative counts from matrix to ensure 100% data consistency across KPI cards and calendar cells
        const selMatrixRow = (processed?.matrix || []).find((m: any) => String(m.emp_id) === String(selectedEmployee?.emp_id)) || {};
        let matrixP = 0, matrixHD = 0, matrixA = 0, matrixH = 0, matrixWO = 0;
        (processed.allDates || []).forEach((d: string) => {
          const st = (selectedEmployee && selectedEmployee[d] !== undefined)
            ? selectedEmployee[d]
            : (selMatrixRow[d] || '-');
          if (st === 'P' || st === '3/4P') matrixP++;
          else if (st === '1/2P' || st === 'HD') matrixHD++;
          else if (st === 'A') matrixA++;
          else if (st === 'H') matrixH++;
          else if (st === 'WO') matrixWO++;
        });

        // Compute total work hours directly from biometric logs duration
        const computedBiometricHours = (empDaily || []).reduce((acc: number, d: any) => {
          if (d.duration && typeof d.duration === 'string' && d.duration.includes(':')) {
            const [h, m] = d.duration.split(':').map(Number);
            return acc + (h || 0) + ((m || 0) / 60);
          }
          if (typeof d.duration === 'number') return acc + d.duration;
          if (d.first_punch && d.last_punch && d.first_punch !== '00:00:00' && d.last_punch !== '00:00:00' && d.first_punch !== d.last_punch) {
            const [inH, inM] = d.first_punch.split(':').map(Number);
            const [outH, outM] = d.last_punch.split(':').map(Number);
            const diff = (outH * 60 + (outM || 0)) - (inH * 60 + (inM || 0));
            return diff > 0 ? acc + (diff / 60) : acc;
          }
          return acc;
        }, 0);

        const totalHours = round2((summaryRow['Total Hours'] && summaryRow['Total Hours'] > 0) ? summaryRow['Total Hours'] : computedBiometricHours);

        const presentCount = summaryRow['Present (P)'] !== undefined ? summaryRow['Present (P)'] : matrixP;
        const halfDayCount = summaryRow['Half Day (HD)'] !== undefined ? summaryRow['Half Day (HD)'] : matrixHD;
        const absentCount = summaryRow['Absent (A)'] !== undefined ? summaryRow['Absent (A)'] : matrixA;
        const holCount = summaryRow['Holidays (H)'] !== undefined ? summaryRow['Holidays (H)'] : matrixH;
        const woCount = summaryRow['Week Off (WO)'] !== undefined ? summaryRow['Week Off (WO)'] : matrixWO;
        const offsAndHolCount = (holCount || matrixH) + (woCount || matrixWO);

        return {
          summaryRow,
          empDaily,
          empLeaveRecords,
          deduction: {
            unassignedAbsenceTotal,
            plAutoDeduct: plUsed,
            clAutoDeduct: clUsed,
            slAutoDeduct: slUsed
          },
          plTotal,
          clTotal,
          slTotal,
          plUsed,
          clUsed,
          slUsed,
          lwpUsed,
          plRemaining,
          clRemaining,
          slRemaining,
          presentCount,
          halfDayCount,
          absentCount,
          unassignedAbsenceTotal,
          offsAndHolCount,
          holCount,
          woCount,
          totalHours
        }
      }
    }

    // Fallback: Direct authoritative computation from store
    const empId = String(selectedEmployee.emp_id || selectedEmployee.id || '')
    const empName = selectedEmployee.emp_name || selectedEmployee.name || 'Employee'
    const dept = selectedEmployee.department || 'General'

    const lb = (store?.leaveBalances || []).find((b: any) => String(b.employeeId || b.emp_id) === empId)
    const empDaily = (store?.attendanceLogs || [])
      .filter((d: any) => String(d.employeeId || d.emp_id) === empId)
      .map((l: any) => ({
        emp_id: empId,
        date: l.date,
        status: l.status || 'P',
        in_time: l.inTime || l.in_time || '',
        out_time: l.outTime || l.out_time || '',
        work_duration: l.workHours || l.work_hours || 0,
      }))

    const plTotal = lb?.plTotal ?? (lb?.pl ?? (lb?.pl_bal ?? 0))
    const clTotal = lb?.clTotal ?? (lb?.cl ?? (lb?.cl_bal ?? 0))
    const slTotal = lb?.slTotal ?? (lb?.sl ?? (lb?.sl_bal ?? 0))
    const plUsed = lb?.plUsed ?? 0
    const clUsed = lb?.clUsed ?? 0
    const slUsed = lb?.slUsed ?? 0
    const lwpUsed = lb?.lwpUsed ?? 0
    const plRemaining = lb?.plRemaining ?? Math.max(plTotal - plUsed, 0)
    const clRemaining = lb?.clRemaining ?? Math.max(clTotal - clUsed, 0)
    const slRemaining = lb?.slRemaining ?? Math.max(slTotal - slUsed, 0)

    const absentCount = empDaily.filter((d: any) => d.status === 'A').length
    const hdCount = empDaily.filter((d: any) => d.status === 'HD').length
    const totalPresent = empDaily.filter((d: any) => d.status === 'P' || d.status === 'WO' || d.status === 'HL').length
    const totalLogged = empDaily.length || 1
    const attendancePct = Math.round((totalPresent / totalLogged) * 100)

    const summaryRow: any = {
      emp_id: empId,
      emp_name: empName,
      department: dept,
      'Attendance %': attendancePct,
      'Present (P)': totalPresent,
      'Absent (A)': absentCount,
      'Half Day (HD)': hdCount,
      'PL Total': plTotal,
      'CL Total': clTotal,
      'SL Total': slTotal,
      'PL Used': plUsed,
      'CL Used': clUsed,
      'SL Used': slUsed,
      'LWP Used': lwpUsed,
      'PL Remaining': plRemaining,
      'CL Remaining': clRemaining,
      'SL Remaining': slRemaining,
      'Payable Days': totalPresent + (hdCount * 0.5)
    }

    const totalHours = round2(empDaily.reduce((acc: number, d: any) => acc + (d.work_duration || 0), 0));
    const unassignedAbsenceTotal = round2(absentCount * 1.0 + hdCount * 0.5);

    return {
      summaryRow,
      empDaily,
      empLeaveRecords: [],
      deduction: {
        unassignedAbsenceTotal,
        plAutoDeduct: plUsed,
        clAutoDeduct: clUsed,
        slAutoDeduct: slUsed
      },
      plTotal,
      clTotal,
      slTotal,
      plUsed,
      clUsed,
      slUsed,
      lwpUsed,
      plRemaining,
      clRemaining,
      slRemaining,
      presentCount: totalPresent,
      halfDayCount: hdCount,
      absentCount,
      unassignedAbsenceTotal,
      offsAndHolCount: 0,
      holCount: 0,
      woCount: 0,
      totalHours
    }
  }, [selectedEmployee, processed, store?.leaveBalances, store?.attendanceLogs])

  const addManualLeaveEntry = () => {
    if (!selectedEmployee || !processed) return
    const { leaveType, leaveValue, startDate, endDate } = newLeaveForm
    const dmyStart = formatDateDMY(startDate)

    const newRecord = {
      'emp id': selectedEmployee.emp_id,
      'emplname': selectedEmployee.emp_name,
      'leave value': Number(leaveValue),
      'leave type': leaveType,
      'start date': dmyStart,
      'end date': dmyStart,
      'department': selectedEmployee.department || 'General',
      isExplicit: true
    }

    const updatedLeaveDetails = [...(processed.leaveDetails || []), newRecord]

    const updatedMatrix = processed.matrix.map((row: any) => {
      if (row.emp_id === selectedEmployee.emp_id) {
        return { ...row, [startDate]: leaveType }
      }
      return row
    })

    setProcessed((prev: any) => {
      const nextMatrix = updatedMatrix
      const nextLeaveDetails = buildLeaveDetailsList(nextMatrix, prev.allDates, workbook?.__leaveBalances__ || {})

      // Update summary for selected employee
      const nextSummary = prev.summary.map((s: any) => {
        if (s.emp_id === selectedEmployee.emp_id) {
          let plCount = s['PL Used'], clCount = s['CL Used'], slCount = s['SL Used']
          if (leaveType === 'PL') plCount += Number(leaveValue)
          else if (leaveType === 'CL') clCount += Number(leaveValue)
          else if (leaveType === 'SL') slCount += Number(leaveValue)

          const plTotal = s['PL Total'] !== undefined ? s['PL Total'] : 12
          const clTotal = s['CL Total'] !== undefined ? s['CL Total'] : 10
          const slTotal = s['SL Total'] !== undefined ? s['SL Total'] : 8

          return {
            ...s,
            'PL Used': plCount,
            'CL Used': clCount,
            'SL Used': slCount,
            'PL Remaining': Math.max(plTotal - plCount, 0),
            'CL Remaining': Math.max(clTotal - clCount, 0),
            'SL Remaining': Math.max(slTotal - slCount, 0),
          }
        }
        return s
      })

      return {
        ...prev,
        matrix: nextMatrix,
        summary: nextSummary,
        leaveDetails: nextLeaveDetails
      }
    })

    showToast(`➕ Logged ${leaveValue} ${leaveType} leave for ${selectedEmployee.emp_name} on ${dmyStart}`)
  }

  const handleAdvancedLeaveRequest = useCallback((leaveData: any) => {
    if (!processed) return;
    const { emp_id, emp_name, leave_type, leave_value, start_date, end_date } = leaveData;
    const dmyStart = formatDateDMY(start_date);
    const dmyEnd = formatDateDMY(end_date || start_date);

    const newRecord = {
      'emp id': emp_id,
      'emplname': emp_name,
      'leave value': Number(leave_value || 1),
      'leave type': leave_type,
      'start date': dmyStart,
      'end date': dmyEnd,
      'department': 'General',
      isExplicit: true
    };

    setProcessed((prev: any) => {
      if (!prev) return prev;
      const updatedMatrix = (prev.matrix || []).map((row: any) => {
        if (String(row.emp_id) === String(emp_id)) {
          return { ...row, [start_date]: leave_type };
        }
        return row;
      });

      const updatedLeaveDetails = [...(prev.leaveDetails || []), newRecord];
      return {
        ...prev,
        matrix: updatedMatrix,
        leaveDetails: updatedLeaveDetails
      };
    });
  }, [processed]);

  const handleLeaveApprovedCallback = useCallback((req: any) => {
    if (!processed) return;
    const { emp_id, emp_name, leave_type, days, start_date, end_date, department } = req;
    const dmyStart = formatDateDMY(start_date);
    const dmyEnd = formatDateDMY(end_date || start_date);

    const newRecord = {
      'emp id': emp_id,
      'emplname': emp_name,
      'leave value': Number(days || 1),
      'leave type': leave_type,
      'start date': dmyStart,
      'end date': dmyEnd,
      'department': department || 'General',
      isExplicit: true
    };

    setProcessed((prev: any) => {
      if (!prev) return prev;
      const updatedMatrix = (prev.matrix || []).map((row: any) => {
        if (String(row.emp_id) === String(emp_id)) {
          return { ...row, [start_date]: leave_type };
        }
        return row;
      });

      const updatedLeaveDetails = [...(prev.leaveDetails || []), newRecord];
      return {
        ...prev,
        matrix: updatedMatrix,
        leaveDetails: updatedLeaveDetails
      };
    });
  }, [processed]);

  const handleLeaveDeletedCallback = useCallback((req: any) => {
    if (!processed || !req) return;
    const { emp_id, start_date } = req;
    const dmyStart = formatDateDMY(start_date);
    setProcessed((prev: any) => {
      if (!prev) return prev;
      const updatedLeaveDetails = (prev.leaveDetails || []).filter((r: any) => {
        if (String(r['emp id']) === String(emp_id) && r.isExplicit) {
          return r['start date'] !== dmyStart;
        }
        return true;
      });
      return {
        ...prev,
        leaveDetails: updatedLeaveDetails
      };
    });
  }, [processed]);

  const tabOptions = [{ id: 'matrix', label: 'Daily Matrix' }]

  const tablesJSX = useMemo(() => {
    if (!processed) return null;
    return (
      <>
        <div className={activeTab === 'matrix' ? 'block' : 'hidden'}>
          <div className="mb-4 flex items-center gap-3">
            {store.isLoaded && <MonthNavigator />}
            {isMonthLoading && (
              <span className="flex items-center gap-1.5 text-[11px] text-blue-500 font-medium animate-pulse">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Loading...
              </span>
            )}
          </div>
          <table className="w-full text-[12px]">
            <thead className="sticky top-0 bg-slate-100 z-20 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-slate-700 sticky left-0 bg-slate-100 border-r border-slate-200 z-30 min-w-[260px] w-[260px]">
                  Employee & Details
                </th>
                {processed.allDates.map((d: any) => (
                  <th key={d} className="text-center px-2 py-3 font-medium text-slate-600 whitespace-nowrap min-w-[36px]">
                    <div className="text-[11px] font-mono font-bold text-slate-800">{parseInt(d.split('-')[2], 10)}</div>
                    <div className="text-[9px] text-slate-400 uppercase">{new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })[0]}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredMatrix.map((row: any, i: any) => (
                <tr
                  key={i}
                  onClick={() => setSelectedEmployee(row)}
                  className="hover:bg-slate-50 border-b border-slate-100 cursor-pointer transition-colors group"
                >
                  <td className="px-4 py-3 sticky left-0 bg-white group-hover:bg-slate-50 border-r border-slate-200 whitespace-nowrap z-10 min-w-[260px] w-[260px]">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-[11px] flex-shrink-0">
                        {row.emp_name.split(' ').map((n: any) => n[0]).join('').slice(0, 2)}
                      </div>
                      <div className="overflow-hidden">
                        <div className="font-semibold text-[13px] text-slate-900 flex items-center gap-2">
                          <span className="truncate max-w-[140px]">{row.emp_name}</span>
                          <span className="font-mono text-[10px] bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-slate-700 font-normal flex-shrink-0">{row.emp_id}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          <div className="text-[10px] text-slate-500 truncate max-w-[80px]">{row.department}</div>
                          {(() => {
                            const summary = processed.summary.find((s: any) => s.emp_id === row.emp_id);
                            if (!summary) return null;
                            return (
                              <div className="flex gap-1 items-center">
                                {summary['PL Remaining'] !== undefined && (
                                  <span className="text-[8.5px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-[1px] rounded uppercase tracking-tight" title={`Used: ${summary['PL Used']}`}>PL {summary['PL Remaining']}</span>
                                )}
                                {summary['CL Remaining'] !== undefined && (
                                  <span className="text-[8.5px] font-bold text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-[1px] rounded uppercase tracking-tight" title={`Used: ${summary['CL Used']}`}>CL {summary['CL Remaining']}</span>
                                )}
                                {summary['SL Remaining'] !== undefined && (
                                  <span className="text-[8.5px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-[1px] rounded uppercase tracking-tight" title={`Used: ${summary['SL Used']}`}>SL {summary['SL Remaining']}</span>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  </td>
                  {processed.allDates.map((d: any) => {
                    const val = row[d] || '-'
                    const color = val === 'P' ? 'bg-emerald-50 text-emerald-700 border-emerald-300' :
                      val === '3/4P' ? 'bg-orange-50 text-orange-800 border-orange-400 font-bold' :
                        val === '1/2P' || val === 'HD' ? 'bg-yellow-50 text-yellow-800 border-yellow-300' :
                          val === 'A' ? 'bg-rose-50 text-rose-700 border-rose-300' :
                            val === 'H' ? 'bg-blue-50 text-blue-700 border-blue-300' :
                              val === 'PL' ? 'bg-emerald-100 text-emerald-800 border-emerald-400 font-black' :
                                val === 'CL' ? 'bg-purple-100 text-purple-800 border-purple-400 font-black' :
                                  val === 'SL' ? 'bg-amber-100 text-amber-800 border-amber-400 font-black' :
                                    'bg-slate-50 text-slate-400 border-slate-200'
                    return (
                      <td key={d} className="px-1 py-1 text-center min-w-[36px]">
                        <span className={`inline-flex w-6 h-6 items-center justify-center rounded-lg text-[9px] font-bold border ${color}`}>
                          {val === '1/2P' ? '½P' : (val === '3/4P' ? '¾P' : val)}
                        </span>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={activeTab === 'leave_details' ? 'block' : 'hidden'}>
          <table className="w-full text-[12px]">
            <thead className="sticky top-0 bg-slate-100 border-b border-slate-200 z-10">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-slate-700">emp id</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-700">emplname</th>
                <th className="text-center px-4 py-3 font-semibold text-slate-700">leave value</th>
                <th className="text-center px-4 py-3 font-semibold text-slate-700">leave type</th>
                <th className="text-center px-4 py-3 font-semibold text-slate-700">start date</th>
                <th className="text-center px-4 py-3 font-semibold text-slate-700">end date</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeaveDetails.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-500">No leave records registered for this filter</td>
                </tr>
              ) : (
                filteredLeaveDetails.map((rec: any, i: any) => {
                  const typeColor = rec['leave type'] === 'PL' ? 'bg-emerald-100 text-emerald-800 border-emerald-300' :
                    rec['leave type'] === 'CL' ? 'bg-purple-100 text-purple-800 border-purple-300' :
                      'bg-amber-100 text-amber-800 border-amber-300'
                  return (
                    <tr
                      key={i}
                      onClick={() => {
                        const emp = (processed?.summary || []).find((s: any) => String(s.emp_id) === String(rec['emp id']) || s.emp_name === rec['emplname'])
                        if (emp) setSelectedEmployee(emp)
                      }}
                      className="hover:bg-slate-50 border-b border-slate-100 cursor-pointer transition-colors text-slate-800"
                      title="Click to view & manage leave balance for this employee"
                    >
                      <td className="px-4 py-2.5 font-mono text-[12px] font-semibold text-slate-900">{rec['emp id']}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-800">{rec['emplname']}</td>
                      <td className="px-4 py-2.5 text-center font-mono font-bold text-amber-700">{rec['leave value']}</td>
                      <td className="px-4 py-2.5 text-center">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${typeColor}`}>
                          {rec['leave type']}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono text-[11px] text-slate-600">{rec['start date']}</td>
                      <td className="px-4 py-2.5 text-center font-mono text-[11px] text-slate-600">{rec['end date']}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        <div className={activeTab === 'summary' ? 'block' : 'hidden'}>
          <table className="w-full text-[12px]">
            <thead className="sticky top-0 bg-slate-100 border-b border-slate-200 z-10">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-slate-700">Employee</th>
                <th className="text-left px-3 py-3 font-semibold text-slate-700">Dept</th>
                <th className="text-center px-3 py-3 font-semibold text-slate-700">Present</th>
                <th className="text-center px-3 py-3 font-semibold text-slate-700">Absent</th>
                <th className="text-center px-3 py-3 font-semibold text-slate-700">PL Rem.</th>
                <th className="text-center px-3 py-3 font-semibold text-slate-700">CL Rem.</th>
                <th className="text-center px-3 py-3 font-semibold text-slate-700">SL Rem.</th>
                <th className="text-center px-3 py-3 font-semibold text-slate-700">LWP</th>
                <th className="text-center px-3 py-3 font-semibold text-slate-700">Attendance %</th>
              </tr>
            </thead>
            <tbody>
              {(processed.summary || [])
                .filter((s: any) => searchQuery === '' || (s.emp_name || '').toLowerCase().includes(searchQuery.toLowerCase()) || (s.emp_id || '').toLowerCase().includes(searchQuery.toLowerCase()))
                .map((s: any, i: any) => (
                  <tr key={i} onClick={() => setSelectedEmployee(s)} className="hover:bg-slate-50 border-b border-slate-100 cursor-pointer text-slate-800">
                    <td className="px-4 py-2.5 font-medium text-slate-900">{s.emp_name} <span className="font-mono text-[10px] text-slate-500">({s.emp_id})</span></td>
                    <td className="px-3 py-2.5 text-slate-600">{s.department}</td>
                    <td className="px-3 py-2.5 text-center font-bold text-emerald-700">{s['Present (P)']}</td>
                    <td className="px-3 py-2.5 text-center font-bold text-rose-700">{s['Absent (A)']}</td>
                    <td className="px-3 py-2.5 text-center font-bold text-emerald-700">{s['PL Remaining']} left</td>
                    <td className="px-3 py-2.5 text-center font-bold text-purple-700">{s['CL Remaining']} left</td>
                    <td className="px-3 py-2.5 text-center font-bold text-amber-700">{s['SL Remaining']} left</td>
                    <td className="px-3 py-2.5 text-center font-bold text-rose-700">{s['LWP Used'] || 0}</td>
                    <td className="px-3 py-2.5 text-center font-mono font-bold text-slate-900">{s['Attendance %']}%</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </>
    )
  }, [processed, activeTab, filteredMatrix, filteredLeaveDetails, searchQuery])

  if (!user) {
    return (
      <div className="relative min-h-screen w-full">
        {/* Startup & Navigation Loader: Minimal Bottom Loading Bar */}
        {(isAppStarting || isPageLoading) && (
          <MinimalBottomLoader
            label={isAppStarting ? "Loading Application" : loaderLabel}
            onComplete={() => {
              if (isAppStarting) setIsAppStarting(false)
              if (isPageLoading) handleLoaderComplete()
            }}
          />
        )}

        {/* Modern Liquid Metal Split Login Form */}
        <ModernLiquidLoginForm
          loginForm={loginForm}
          setLoginForm={setLoginForm}
          loginError={loginError}
          setLoginError={setLoginError}
          handleLogin={handleLogin}
          showPassword={showPassword}
          setShowPassword={setShowPassword}
          isDark={isDark}
          toggleTheme={toggleTheme}
          showToast={showToast}
        />

        {/* Floating Developer / Demo Role Launcher Widget */}
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2 font-sans">
          <AnimatePresence>
            {showDevWidget && (
              <motion.div
                initial={{ opacity: 0, y: 15, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-4 w-84 mb-1 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold text-slate-200 tracking-wide uppercase">Role Based Quick Logins</span>
                  <span className="text-[9px] bg-amber-400/25 text-amber-300 font-bold px-1.5 py-0.5 rounded font-mono">DEMO ROLES</span>
                </div>
                <div className="flex flex-col gap-1.5 max-h-[400px] overflow-y-auto pr-1">
                  {/* SUPERUSER SWATHI */}
                  <button
                    onClick={() => { setLoginForm({ email: 'swathi@autocratengineers.in', password: '12345' }); setLoginError(''); setShowDevWidget(false); showToast('Superuser (Swathi A) credentials filled. Click Login!', 'info') }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 text-left text-xs text-slate-200 transition-all duration-200 flex items-center justify-between group"
                  >
                    <div>
                      <div className="font-semibold text-[11px] text-purple-300">Swathi A (Admin)</div>
                      <div className="text-[9px] text-slate-400 font-mono">swathi@autocratengineers.in</div>
                    </div>
                    <span className="font-mono text-[8.5px] bg-purple-900/60 text-purple-200 border border-purple-700/50 px-1.5 py-0.5 rounded font-bold">SUPERUSER</span>
                  </button>

                  {/* SUPERUSER BALA */}
                  <button
                    onClick={() => { setLoginForm({ email: 'bala@autocratengineers.in', password: '12345' }); setLoginError(''); setShowDevWidget(false); showToast('Superuser (Bala) credentials filled. Click Login!', 'info') }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 text-left text-xs text-slate-200 transition-all duration-200 flex items-center justify-between group"
                  >
                    <div>
                      <div className="font-semibold text-[11px] text-purple-300">Bala (Admin / HR)</div>
                      <div className="text-[9px] text-slate-400 font-mono">bala@autocratengineers.in</div>
                    </div>
                    <span className="font-mono text-[8.5px] bg-purple-900/60 text-purple-200 border border-purple-700/50 px-1.5 py-0.5 rounded font-bold">SUPERUSER</span>
                  </button>

                  {/* HR ANURAJ */}
                  <button
                    onClick={() => { setLoginForm({ email: 'anuraj@autocratengineers.in', password: '12345' }); setLoginError(''); setShowDevWidget(false); showToast('HR (K AnuRaj) credentials filled. Click Login!', 'info') }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 text-left text-xs text-slate-200 transition-all duration-200 flex items-center justify-between group"
                  >
                    <div>
                      <div className="font-semibold text-[11px] text-indigo-300">K AnuRaj (HR)</div>
                      <div className="text-[9px] text-slate-400 font-mono">anuraj@autocratengineers.in</div>
                    </div>
                    <span className="font-mono text-[8.5px] bg-indigo-900/60 text-indigo-200 border border-indigo-700/50 px-1.5 py-0.5 rounded font-bold">HR</span>
                  </button>

                  {/* HR PRIYADARSHINI */}
                  <button
                    onClick={() => { setLoginForm({ email: 'priyadarshini@autocratengineers.in', password: '12345' }); setLoginError(''); setShowDevWidget(false); showToast('HR (Priyadarshini) credentials filled. Click Login!', 'info') }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 text-left text-xs text-slate-200 transition-all duration-200 flex items-center justify-between group"
                  >
                    <div>
                      <div className="font-semibold text-[11px] text-indigo-300">Priyadarshini (HR)</div>
                      <div className="text-[9px] text-slate-400 font-mono">priyadarshini@autocrat...</div>
                    </div>
                    <span className="font-mono text-[8.5px] bg-indigo-900/60 text-indigo-200 border border-indigo-700/50 px-1.5 py-0.5 rounded font-bold">HR</span>
                  </button>

                  {/* HOD CNC ABHISHEK (UNDER SELVA) */}
                  <button
                    onClick={() => { setLoginForm({ email: 'abhishek@autocratengineers.in', password: '12345' }); setLoginError(''); setShowDevWidget(false); showToast('HOD CNC (Abhishek Gowda - reports to Selva) credentials filled. Click Login!', 'info') }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 text-left text-xs text-slate-200 transition-all duration-200 flex items-center justify-between group"
                  >
                    <div>
                      <div className="font-semibold text-[11px] text-blue-300">Abhishek (CNC - under Selva)</div>
                      <div className="text-[9px] text-slate-400 font-mono">abhishek@autocrat...</div>
                    </div>
                    <span className="font-mono text-[8.5px] bg-blue-900/60 text-blue-200 border border-blue-700/50 px-1.5 py-0.5 rounded font-bold">HOD CNC</span>
                  </button>

                  {/* HEAD OF OPS, IT, DATA ENTRY, VMC - SELVA */}
                  <button
                    onClick={() => { setLoginForm({ email: 'selva@autocratengineers.in', password: '12345' }); setLoginError(''); setShowDevWidget(false); showToast('Head of Ops / IT / Data Entry (Selvadurai) credentials filled. Click Login!', 'info') }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 text-left text-xs text-slate-200 transition-all duration-200 flex items-center justify-between group"
                  >
                    <div>
                      <div className="font-semibold text-[11px] text-blue-300">Selvadurai S K (Ops / IT / DE)</div>
                      <div className="text-[9px] text-slate-400 font-mono">selva@autocratengineers.in</div>
                    </div>
                    <span className="font-mono text-[8.5px] bg-blue-900/60 text-blue-200 border border-blue-700/50 px-1.5 py-0.5 rounded font-bold">HEAD OPS/IT/DE</span>
                  </button>

                  {/* HOD ACCOUNTS BHARATH */}
                  <button
                    onClick={() => { setLoginForm({ email: 'bharath@autocratengineers.in', password: '12345' }); setLoginError(''); setShowDevWidget(false); showToast('HOD Accounts (Bharath) credentials filled. Click Login!', 'info') }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 text-left text-xs text-slate-200 transition-all duration-200 flex items-center justify-between group"
                  >
                    <div>
                      <div className="font-semibold text-[11px] text-blue-300">Bharath (Accounts)</div>
                      <div className="text-[9px] text-slate-400 font-mono">bharath@autocratengineers.in</div>
                    </div>
                    <span className="font-mono text-[8.5px] bg-blue-900/60 text-blue-200 border border-blue-700/50 px-1.5 py-0.5 rounded font-bold">HOD ACCTS</span>
                  </button>

                  {/* HOD LOGISTICS MARY */}
                  <button
                    onClick={() => { setLoginForm({ email: 'mary@autocratengineers.in', password: '12345' }); setLoginError(''); setShowDevWidget(false); showToast('HOD Logistics (Mary Basilica) credentials filled. Click Login!', 'info') }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 text-left text-xs text-slate-200 transition-all duration-200 flex items-center justify-between group"
                  >
                    <div>
                      <div className="font-semibold text-[11px] text-blue-300">Mary Basilica (Logistics)</div>
                      <div className="text-[9px] text-slate-400 font-mono">mary@autocratengineers.in</div>
                    </div>
                    <span className="font-mono text-[8.5px] bg-blue-900/60 text-blue-200 border border-blue-700/50 px-1.5 py-0.5 rounded font-bold">HOD LOGIS</span>
                  </button>

                  {/* MERVIN ADMIN (By Employee ID 2011) */}
                  <button
                    onClick={() => { setLoginForm({ email: '2011', password: '12345' }); setLoginError(''); setShowDevWidget(false); showToast('Admin (Mervin, ID: 2011) credentials filled. Click Login!', 'info') }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 text-left text-xs text-slate-200 transition-all duration-200 flex items-center justify-between group"
                  >
                    <div>
                      <div className="font-semibold text-[11px] text-amber-300">Mervin Ezekiel V (By ID)</div>
                      <div className="text-[9px] text-slate-400 font-mono">Employee ID: 2011</div>
                    </div>
                    <span className="font-mono text-[8.5px] bg-amber-900/60 text-amber-200 border border-amber-700/50 px-1.5 py-0.5 rounded font-bold">ADMIN ID</span>
                  </button>

                  {/* EMPLOYEE DIRECT ID LOGIN */}
                  <button
                    onClick={() => { setLoginForm({ email: '212230027', password: '12345' }); setLoginError(''); setShowDevWidget(false); showToast('Employee ID (212230027) filled. Click Login!', 'info') }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 text-left text-xs text-slate-200 transition-all duration-200 flex items-center justify-between group"
                  >
                    <div>
                      <div className="font-semibold text-[11px] text-emerald-300">C G Shashanth (By ID)</div>
                      <div className="text-[9px] text-slate-400 font-mono">Employee ID: 212230027</div>
                    </div>
                    <span className="font-mono text-[8.5px] bg-emerald-900/60 text-emerald-200 border border-emerald-700/50 px-1.5 py-0.5 rounded font-bold">EMP ID</span>
                  </button>

                  {/* EMPLOYEE NIKHIL */}
                  <button
                    onClick={() => { setLoginForm({ email: '212230028', password: '12345' }); setLoginError(''); setShowDevWidget(false); showToast('Employee ID (212230028) filled. Click Login!', 'info') }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 text-left text-xs text-slate-200 transition-all duration-200 flex items-center justify-between group"
                  >
                    <div>
                      <div className="font-semibold text-[11px] text-emerald-300">Nikhil Hanchate (By ID)</div>
                      <div className="text-[9px] text-slate-400 font-mono">Employee ID: 212230028</div>
                    </div>
                    <span className="font-mono text-[8.5px] bg-emerald-900/60 text-emerald-200 border border-emerald-700/50 px-1.5 py-0.5 rounded font-bold">EMP ID</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            onClick={() => setShowDevWidget(!showDevWidget)}
            className="flex items-center justify-center w-11 h-11 rounded-full bg-slate-900 hover:bg-slate-800 text-white shadow-xl hover:shadow-2xl border border-slate-800 transition-all duration-300 hover:scale-105 active:scale-95"
            title="Developer / Demo Quick Logins"
          >
            <Key className="w-5 h-5 text-amber-400 animate-pulse duration-1000" />
          </button>
        </div>

        {/* Global Toast inside Login */}
        <AnimatePresence>
          {toast && (
            <motion.div initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }} className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white rounded-full px-5 py-3 flex items-center gap-3 shadow-2xl border border-slate-800">
              <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center">
                {toast.type === 'error' ? <AlertCircle className="w-4 h-4 text-rose-400" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
              </div>
              <span className="text-[13px] font-medium max-w-[420px] truncate text-white">{toast.msg}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  }



  if (user?.role === 'employee') {
    const uEmpId = String(user.emp_id || (user.email && USER_METADATA_REGISTRY[user.email]?.emp_id) || '').trim()
    const uEmpNorm = uEmpId.replace(/^0+/, '').split('.')[0]
    const uName = String(user?.name || (user?.email && USER_METADATA_REGISTRY[user.email]?.name) || '').toLowerCase().trim()

    // Match employee strictly for the current logged-in employee
    let emp: any = null

    // Check if selectedEmployee actually matches current user
    if (selectedEmployee) {
      const selId = String(selectedEmployee.emp_id || '').replace(/^0+/, '').split('.')[0]
      const selCode = String(selectedEmployee.emp_code || '').replace(/^0+/, '').split('.')[0]
      const selName = String(selectedEmployee.emp_name || '').toLowerCase().trim()
      if (
        (uEmpNorm && (selId === uEmpNorm || selCode === uEmpNorm)) ||
        ((uEmpNorm === '212230030' || uEmpNorm === '2011') &&
          (selId === '212230030' || selId === '2011' || selCode === '212230030' || selName.includes('mervin'))) ||
        (uName && !uName.startsWith('employee ') && (selName.includes(uName) || uName.includes(selName)))
      ) {
        emp = selectedEmployee
      }
    }

    if (!emp) {
      emp = (processed?.summary || []).find((s: any) => {
        const sid = String(s.emp_id || '').replace(/^0+/, '').split('.')[0]
        const scode = String(s.emp_code || '').replace(/^0+/, '').split('.')[0]
        const sdb = String(s.db_id || '').replace(/^0+/, '').split('.')[0]
        return (
          (uEmpNorm && (sid === uEmpNorm || scode === uEmpNorm || sdb === uEmpNorm)) ||
          ((uEmpNorm === '212230030' || uEmpNorm === '2011') &&
            (sid === '212230030' || sid === '2011' || scode === '212230030' || String(s.emp_name || '').toLowerCase().includes('mervin')))
        )
      }) ||
        (processed?.summary || []).find((s: any) => {
          return uName && !uName.startsWith('employee ') && s.emp_name && (
            s.emp_name.toLowerCase().includes(uName) || uName.includes(s.emp_name.toLowerCase())
          )
        }) || null
    }

    if (!emp) {
      const roster = store?.employees || processed?.employees || []
      const rEmp = roster.find((e: any) => {
        const eid = String(e.emp_id || e.id || '').replace(/^0+/, '').split('.')[0]
        const ecode = String(e.emp_code || '').replace(/^0+/, '').split('.')[0]
        return (
          (uEmpNorm && (eid === uEmpNorm || ecode === uEmpNorm)) ||
          ((uEmpNorm === '212230030' || uEmpNorm === '2011') &&
            (eid === '212230030' || eid === '2011' || ecode === '212230030' || String(e.emp_name || e.name || '').toLowerCase().includes('mervin')))
        )
      })
      if (rEmp) {
        emp = {
          ...rEmp,
          emp_id: String(rEmp.emp_code || rEmp.emp_id || uEmpId),
          emp_name: rEmp.emp_name || rEmp.name || user.name,
          department: rEmp.department || user.department || '23-IT'
        }
      }
    }

    if (!emp) {
      emp = {
        emp_id: uEmpId || '212230030',
        emp_code: uEmpId || '212230030',
        emp_name: user.name || 'MERVIN EZEKIEL V PANIKULAM',
        department: user.department || '23-IT',
        designation: (user as any)?.designation || 'SAP Data Analyst',
        status: 'Working'
      }
    }

    const empTargetId = String(emp?.emp_id || user?.emp_id || '').replace(/^0+/, '').split('.')[0]

    const matrixRow = (processed?.matrix || []).find((m: any) => {
      const mid = String(m.emp_id || '').replace(/^0+/, '').split('.')[0]
      const mcode = String(m.emp_code || '').replace(/^0+/, '').split('.')[0]
      return mid === empTargetId || mcode === empTargetId ||
        (m.emp_name && emp?.emp_name && m.emp_name.toLowerCase().trim() === emp.emp_name.toLowerCase().trim())
    }) || {}

    const empDailyLogs = (processed?.daily || []).filter((d: any) => {
      const did = String(d.emp_id || '').replace(/^0+/, '').split('.')[0]
      const dcode = String(d.emp_code || '').replace(/^0+/, '').split('.')[0]
      const dname = String(d.emp_name || '').toLowerCase().trim()
      return did === empTargetId || dcode === empTargetId ||
        ((empTargetId === '212230030' || empTargetId === '2011') && (did === '212230030' || did === '2011' || dname.includes('mervin'))) ||
        (emp?.emp_name && dname && dname === emp.emp_name.toLowerCase().trim())
    })
    const empLeavesList = (empDetails as any)?.leavesList || []

    // Read-only calendar days snapshot + ephemeral client-side what-if overrides for Salary Calculator
    const empSelMonth: string = store.selectedMonth || processed?.allDates?.[0]?.substring(0, 7) || '2026-11'
    const [empCalYear, empCalMonth] = empSelMonth.split('-').map(Number)
    const empDaysInMonth = new Date(empCalYear, empCalMonth, 0).getDate()
    const empTodayMs = new Date().setHours(0, 0, 0, 0)
    const empMonthLabel = new Date(empCalYear, empCalMonth - 1, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    })

    const employeeCalendarDays: AttendanceDayInput[] = []
    let empSimulatedCount = 0
    for (let dayNum = 1; dayNum <= empDaysInMonth; dayNum++) {
      const dStr = `${empCalYear}-${String(empCalMonth).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
      const dateMs = new Date(dStr + 'T00:00:00').setHours(0, 0, 0, 0)
      const isFutureDay = dateMs > empTodayMs
      const rawSt = (matrixRow && matrixRow[dStr] !== undefined)
        ? matrixRow[dStr]
        : (emp && emp[dStr] !== undefined ? emp[dStr] : '-')
      const empDojVal = emp?.doj || matrixRow?.doj || null
      const dayLog = processed?.daily
        ? processed.daily.find((r: any) => String(r.emp_id) === String(emp?.emp_id || user?.emp_id) && r.date === dStr)
        : null
      const isHol = rawSt === 'H' || (dayLog?.status && String(dayLog.status).toUpperCase() === 'H') || Boolean(KNOWN_HOLIDAYS_2026[dStr])
      const baseSt = isHol
        ? 'H'
        : isFutureDay
          ? '-'
          : (rawSt === '-' || rawSt === 'UNRECORDED')
            ? '-'
            : (['P', '3/4P', '1/2P', 'HD', 'WO', 'H', 'PL', 'CL', 'SL'].includes(rawSt)
              ? rawSt
              : resolveAttendanceStatus(rawSt, dStr, empDojVal, dayLog?.duration, processed?.lastRecordedDateStr))
      const simSt = simulatedStatuses[dStr]
      const isSim = Boolean(simSt)
      if (isSim) empSimulatedCount += 1
      const effectiveSt = simSt || baseSt
      const workedHours = isSim
        ? getSimulatedHoursForStatus(effectiveSt)
        : parsePunchDurationHours(dayLog)

      employeeCalendarDays.push({
        date: dStr,
        status: effectiveSt,
        workedHours,
        isSimulated: isSim,
      })
    }

    return (
      <div className="min-h-screen flex flex-col text-slate-900 dark:text-slate-100 font-sans bg-[#e8edf5] dark:bg-[#0b0f19] transition-colors duration-200 selection:bg-[#3b5bfd]/25 selection:text-[#3b5bfd]">
        {/* Startup & Navigation Loader: Minimal Bottom Loading Bar */}
        {(isAppStarting || isPageLoading) && (
          <MinimalBottomLoader
            label={isAppStarting ? "Loading Application" : loaderLabel}
            onComplete={() => {
              if (isAppStarting) setIsAppStarting(false)
              if (isPageLoading) handleLoaderComplete()
            }}
          />
        )}
        {/* Header matching Login Screen Theme */}
        <header className="px-3 sm:px-6 py-3 flex items-center justify-between gap-2 bg-white/80 dark:bg-[#111726]/85 backdrop-blur-xl border-b border-slate-200/80 dark:border-white/10 shadow-sm text-slate-800 dark:text-slate-100 sticky top-0 z-40 transition-colors duration-300">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="h-9 px-2.5 rounded-xl bg-white dark:bg-white/10 border border-slate-200/60 dark:border-white/10 flex items-center justify-center shadow-xs overflow-hidden shrink-0">
              <img src="/autocrat-official-logo.jpg" alt="Logo" className="h-7 w-auto object-contain" />
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-extrabold text-[15px] hidden lg:inline tracking-tight text-slate-900 dark:text-white truncate">
                Autocrat Engineers
              </span>
              <span
                className="text-xl font-bold text-[#304FFE] dark:text-[#60a5fa] ml-0.5 select-none hidden sm:inline"
                style={{ fontFamily: "'Dancing Script', 'Caveat', cursive, sans-serif" }}
              >
                Attendo
              </span>
            </div>
          </div>

          {/* Centered Apple-Style Glassmorphic Salary Calculator Pill */}
          <div className="flex items-center justify-center shrink-0">
            <SalaryCalculatorBubble
              days={employeeCalendarDays}
              monthLabel={empMonthLabel}
              empName={emp?.emp_name || user?.name || 'Employee'}
              empId={String(emp?.emp_code || emp?.emp_id || user?.emp_id || 'EMP')}
              simulatedCount={empSimulatedCount}
              onResetSimulation={() => setSimulatedStatuses({})}
              showToast={showToast}
            />
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Unified Container: ME Profile Logo (Left) + Toggle Switch (Right) */}
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-2xl golden-gate-glass shadow-xs">
              {/* Profile Avatar Button on the Left */}
              <button
                type="button"
                onClick={() => setIsProfileOpen(true)}
                className="w-8 h-8 rounded-full bg-[#304FFE] hover:bg-[#253dc5] text-white font-bold text-xs flex items-center justify-center shadow-md transition-transform hover:scale-105 active:scale-95 cursor-pointer outline-none"
                title="Open My Profile & Leave Balances"
              >
                {(emp?.emp_name || user.name || 'EM').split(' ').map((n: string) => n[0]).slice(0, 2).join('')}
              </button>

              {/* Divider */}
              <div className="w-px h-5 bg-slate-300 dark:bg-white/20" />

              {/* Day / Night Theme Toggle Switch on the Right */}
              <div className="flex items-center">
                <DayNightSwitch checked={isDark} onChange={toggleTheme} id="employee-portal-theme-switch" />
              </div>
            </div>

            <button
              onClick={() => { setUser(null); setSelectedEmployee(null); setIsProfileOpen(false); setLoginForm({ email: '', password: '' }); showToast("Logged out successfully", "success") }}
              className="p-2 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/10 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:border-rose-900/50 dark:hover:text-rose-400 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer shadow-xs"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Layout Container: Left Liquid Prism Sidebar + Main Content */}
        <div className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 py-4 flex flex-col md:flex-row gap-6 items-start relative">
          {/* Left-Side Liquid Prism Sidebar (Desktop / Tablet) */}
          {employeeNavLayout === 'sidebar' && (
            <div className="hidden md:block">
              <LiquidPrismNav
                activeTab={employeeViewTab}
                onChangeTab={handleEmployeeTabChange}
                layout="sidebar"
                onToggleLayout={toggleEmployeeNavLayout}
                empName={emp?.emp_name}
                empId={emp?.emp_code || emp?.emp_id}
                department={emp?.department}
              />
            </div>
          )}

          {/* Main Portal View */}
          <main className="flex-1 min-w-0 w-full space-y-4 sm:space-y-6">
            {!emp ? (
              <div className="material-card p-12 text-center space-y-3 bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-white/10 shadow-sm rounded-2xl">
                <FileSpreadsheet className="w-10 h-10 text-slate-400 mx-auto" />
                <p className="text-[13px] text-slate-600 dark:text-slate-400 font-medium">No Attendance Data Loaded Yet</p>
              </div>
            ) : (
              <>
                {/* Employee Clean Hero Card matching Login Screen Molten Sapphire Theme */}
                <div className="bg-gradient-to-r from-[#03091e] via-[#09226e] to-[#1e46c7] rounded-3xl text-white shadow-xl border border-white/15 overflow-hidden transition-all duration-300 relative">
                  <div className="px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-bold tracking-wide uppercase bg-white/10 backdrop-blur-md border border-white/20 text-white shadow-sm">
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                          EMPLOYEE PORTAL
                        </span>
                        <span className="text-[11px] text-cyan-200/90 font-mono">
                          {store.selectedMonth || 'Current Month'}
                        </span>
                      </div>

                      {/* Hide name, ID and department smoothly when dropdown is open to prevent repetition */}
                      <AnimatePresence initial={false}>
                        {!isAccountDetailsDropdownOpen && (
                          <motion.div
                            key="employee-blue-details"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{
                              height: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
                              opacity: { duration: 0.25, ease: 'easeOut' }
                            }}
                            className="overflow-hidden space-y-1"
                          >
                            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-md">
                              {emp.emp_name}
                            </h1>
                            <p className="text-xs text-blue-100/90 font-mono flex items-center gap-2 flex-wrap">
                              <span>ID: <strong className="text-white font-bold">{emp.emp_code || emp.emp_id}</strong></span>
                              <span>•</span>
                              <span>Department: <strong className="text-white font-bold">{emp.department || 'General'}</strong></span>
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        onClick={() => setIsAccountDetailsDropdownOpen(prev => !prev)}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-xs shadow-md transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 backdrop-blur-md cursor-pointer"
                        title="Click to toggle Account Details"
                      >
                        <User className="w-4 h-4 text-cyan-300" />
                        <span>Account Details</span>
                        <ChevronDown className={`w-4 h-4 opacity-80 transition-transform duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${isAccountDetailsDropdownOpen ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* Smooth Full-Width Roll-down / Accordion Drawer matching Login Card */}
                  <AnimatePresence initial={false}>
                    {isAccountDetailsDropdownOpen && (
                      <motion.div
                        key="account-details-accordion"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                          height: { duration: 0.48, ease: [0.16, 1, 0.3, 1] },
                          opacity: { duration: 0.3, ease: 'easeInOut' }
                        }}
                        className="overflow-hidden border-t border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111726] text-slate-800 dark:text-slate-100 shadow-inner"
                      >
                        <motion.div
                          initial={{ y: -14, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ y: -10, opacity: 0 }}
                          transition={{ duration: 0.4, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
                          className="p-6 pt-5 pb-6 space-y-4"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                              <Briefcase className="w-4 h-4 text-[#304FFE] dark:text-[#60a5fa]" />
                              <span>Employee Account Information</span>
                            </div>
                          </div>

                          {/* Full-width responsive metadata grid */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                            {/* Full Name */}
                            <div className="sm:col-span-2 lg:col-span-2 bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-2xl p-3.5 shadow-xs">
                              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Full Name</div>
                              <div className="font-bold text-slate-800 dark:text-slate-100 mt-1 text-[13px] tracking-wide break-words">
                                {emp.emp_name}
                              </div>
                            </div>

                            {/* Email Address */}
                            <div className="sm:col-span-2 lg:col-span-2 bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-2xl p-3.5 shadow-xs">
                              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email Address</div>
                              <div className="font-mono text-slate-700 dark:text-slate-200 mt-1 text-[13px] break-all select-all">
                                {user?.email || 'mvp@autocratengineers.in'}
                              </div>
                            </div>

                            {/* Employee ID */}
                            <div className="bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-2xl p-3.5 shadow-xs">
                              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Employee ID</div>
                              <div className="font-mono font-bold text-[#304FFE] dark:text-[#60a5fa] mt-1 text-[13px]">{emp.emp_code || emp.emp_id}</div>
                            </div>

                            {/* Department */}
                            <div className="bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-2xl p-3.5 shadow-xs">
                              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Department</div>
                              <div className="font-semibold text-slate-800 dark:text-slate-200 mt-1 text-[13px]">{emp.department || 'General'}</div>
                            </div>

                            {/* Role Assigned */}
                            <div className="bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-2xl p-3.5 shadow-xs">
                              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Role Assigned</div>
                              <div className="font-bold uppercase tracking-wider text-[#304FFE] dark:text-[#60a5fa] mt-1 text-[13px]">{user?.primaryRole || user?.role || 'EMPLOYEE'}</div>
                            </div>

                            {/* Employment */}
                            <div className="bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-2xl p-3.5 shadow-xs">
                              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Employment</div>
                              <div className={`font-bold mt-1 text-[13px] ${(emp.status || 'Working') === 'Resigned' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                {emp.status || 'Working'}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Fluid Animated Tab Content Container (swipeable, enter-only slide: no exit-wait so content can never get stuck blank) */}
                <motion.div
                  key={employeeViewTab}
                  ref={swipeAreaRef}
                  initial={{ opacity: 0, x: employeeSlideDirection * 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-6 overflow-hidden [touch-action:pan-y] [overscroll-behavior-x:contain]"
                  onTouchStart={(e) => {
                    setCalendarHoverCard(null);
                    if (e.touches.length !== 1) return;
                    touchStartXRef.current = e.touches[0].clientX;
                    touchStartYRef.current = e.touches[0].clientY;
                  }}
                  onTouchMove={() => {
                    setCalendarHoverCard(null);
                  }}
                  onTouchEnd={(e) => {
                    setCalendarHoverCard(null);
                    if (touchStartXRef.current == null) return;
                    const startX = touchStartXRef.current;
                    const startY = touchStartYRef.current ?? 0;
                    // Ignore swipes starting at screen edge (OS back gesture zone)
                    if (startX < 24 || startX > window.innerWidth - 24) {
                      touchStartXRef.current = null;
                      return;
                    }
                    const endX = e.changedTouches[0].clientX;
                    const endY = e.changedTouches[0].clientY;
                    const dx = endX - startX;
                    const dy = endY - startY;
                    touchStartXRef.current = null;
                    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
                    if (!handleEmployeeSwipe()) return;
                    goToEmployeeTab(dx < 0 ? 1 : -1);
                  }}
                >
                  {/* TAB 1 (MIDDLE): DAILY ATTENDANCE LOG CALENDAR */}
                  {employeeViewTab === 'attendance' && (
                    <div className="bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-white/10 rounded-2xl sm:rounded-3xl p-3 sm:p-6 shadow-sm space-y-3 sm:space-y-4 pb-20 sm:pb-6 overflow-y-auto max-h-none sm:h-[560px]">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-white/5 pb-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-[#304FFE]/10 dark:bg-[#304FFE]/20 text-[#304FFE] dark:text-[#60a5fa] flex items-center justify-center font-bold">
                            <Calendar className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Daily Attendance Log</h3>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">Monthly biometric presence & day-by-day status calendar</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-xs flex-wrap">
                          {empSimulatedCount > 0 && (
                            <button
                              type="button"
                              onClick={() => setSimulatedStatuses({})}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-cyan-50 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-300/80 dark:border-cyan-500/30 hover:bg-cyan-100 dark:hover:bg-cyan-500/25 transition-colors cursor-pointer"
                              title="Reset simulated statuses back to recorded attendance (read-only)"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Reset ({empSimulatedCount})</span>
                            </button>
                          )}
                          <MonthNavigator />
                        </div>
                      </div>

                      {/* Day of Week Headers - Monday to Sunday */}
                      <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-[9px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        <div>Mon</div>
                        <div>Tue</div>
                        <div>Wed</div>
                        <div>Thu</div>
                        <div>Fri</div>
                        <div className="text-slate-700 dark:text-slate-300 font-extrabold">Sat</div>
                        <div className="text-rose-600 dark:text-rose-400 font-extrabold">Sun</div>
                      </div>

                      <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-[10.5px] sm:text-[11px]">
                        {(() => {
                          // ── Derive year & month from store.selectedMonth (authoritative for all months Jan–Dec) ──
                          const selMonth: string = store.selectedMonth || processed.allDates?.[0]?.substring(0, 7) || '2026-10'
                          const [calYear, calMonth] = selMonth.split('-').map(Number)
                          const daysInMonth = new Date(calYear, calMonth, 0).getDate()

                          // Build full 1-to-N date array for the selected month
                          const fullMonthDates: string[] = []
                          for (let d = 1; d <= daysInMonth; d++) {
                            fullMonthDates.push(`${calYear}-${String(calMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
                          }

                          // Padding blanks so Mon is col-1 (Monday-first calendar)
                          const firstDObj = new Date(fullMonthDates[0] + 'T00:00:00')
                          const paddingDays = (firstDObj.getDay() + 6) % 7
                          const paddingCells = Array.from({ length: paddingDays }).map((_: any, i: number) => (
                            <div key={`pad-${i}`} className="bg-slate-50/40 dark:bg-white/[0.02] border border-dashed border-slate-200 dark:border-white/5 rounded-xl sm:rounded-2xl h-11 sm:h-14"></div>
                          ))

                          const todayMs = new Date().setHours(0, 0, 0, 0)

                          const dateCells = fullMonthDates.map((d: any) => {
                            const dateMs = new Date(d + 'T00:00:00').setHours(0, 0, 0, 0)
                            const isFuture = dateMs > todayMs

                            const rawStatus = (matrixRow && matrixRow[d] !== undefined)
                              ? matrixRow[d]
                              : (emp && emp[d] !== undefined ? emp[d] : '-')
                            const empDoj = emp?.doj || matrixRow?.doj || null
                            const dayLog = processed.daily ? processed.daily.find((r: any) => String(r.emp_id) === String(emp?.emp_id || user?.emp_id) && r.date === d) : null

                            // Holiday detection — checked before future override
                            const isHoliday = rawStatus === 'H' || (dayLog?.status && String(dayLog.status).toUpperCase() === 'H') || Boolean(KNOWN_HOLIDAYS_2026[d])

                            // Future / unreached dates: show "-" unless it's a holiday
                            const baseStatus = isHoliday
                              ? 'H'
                              : isFuture
                                ? '-'
                                : (rawStatus === '-' || rawStatus === 'UNRECORDED')
                                  ? '-'
                                  : (['P', '3/4P', '1/2P', 'HD', 'WO', 'H', 'PL', 'CL', 'SL'].includes(rawStatus)
                                    ? rawStatus
                                    : resolveAttendanceStatus(rawStatus, d, empDoj, dayLog?.duration, processed?.lastRecordedDateStr))
                            const isSimulatedCell = Boolean(simulatedStatuses[d])
                            const status = simulatedStatuses[d] || baseStatus
                            const dayNum = parseInt(d.split('-')[2], 10)

                            const color = status === 'P'
                              ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/30'
                              : status === '3/4P'
                                ? 'bg-orange-50/80 dark:bg-orange-500/20 text-orange-800 dark:text-orange-400 border-orange-300 dark:border-orange-500/30 font-bold'
                                : status === '1/2P' || status === 'HD'
                                  ? 'bg-yellow-50 dark:bg-yellow-500/20 text-yellow-800 dark:text-yellow-300 border-yellow-300 dark:border-yellow-500/30 font-semibold'
                                  : status === 'A'
                                    ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-300 dark:border-rose-500/30'
                                    : status === 'PL'
                                      ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-400 font-bold'
                                      : status === 'CL'
                                        ? 'bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300 border-purple-400 font-bold'
                                        : status === 'SL'
                                          ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-400 font-bold'
                                          : status === 'H'
                                            ? 'bg-blue-500 text-white border-blue-600 font-extrabold shadow-sm'
                                            : status === 'WO'
                                              ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800/40 font-semibold'
                                              : 'bg-slate-50 dark:bg-slate-800/40 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-800'

                            const displayLabel = status === '1/2P' ? '½P' : (status === '3/4P' ? '¾P' : status)

                            const firstPunch = dayLog?.first_punch && dayLog.first_punch !== '00:00:00' ? dayLog.first_punch : (dayLog?.in_time && dayLog.in_time !== '00:00:00' ? dayLog.in_time : null)
                            const rawPunchRecords = String(dayLog?.punch_records || '')
                            const hasOutInRecords = rawPunchRecords.toLowerCase().includes('(out)') || (dayLog?.all_punches && dayLog.all_punches.length >= 2)
                            const distinctOutTime = dayLog?.out_time && dayLog.out_time !== '00:00:00' && dayLog.out_time !== dayLog.in_time ? dayLog.out_time : null
                            const validLastPunch = dayLog?.last_punch && dayLog.last_punch !== '00:00:00' && dayLog.last_punch !== firstPunch ? dayLog.last_punch : null
                            const lastPunch = hasOutInRecords
                              ? (validLastPunch || distinctOutTime || (dayLog?.all_punches && dayLog.all_punches.length > 1 ? dayLog.all_punches[dayLog.all_punches.length - 1] : null))
                              : (distinctOutTime || validLastPunch)
                            const hasInPunch = Boolean(firstPunch)
                            const hasOutPunch = Boolean(lastPunch && lastPunch !== firstPunch)

                            const punchMatches = [...rawPunchRecords.matchAll(/(\d{1,2}:\d{2}(?::\d{2})?)\s*(?:\(([a-zA-Z]+)\))?/g)]
                            const dayPunchesList = (dayLog?.punch_details && dayLog.punch_details.length > 0)
                              ? dayLog.punch_details
                              : (punchMatches.length > 0
                                ? punchMatches.map((m, mIdx) => ({ time: m[1], type: (m[2] ? m[2].toLowerCase() : (mIdx % 2 === 1 ? 'out' : 'in')) as 'in' | 'out' }))
                                : (hasInPunch ? [{ time: firstPunch, type: 'in' as const }, ...(hasOutPunch ? [{ time: lastPunch, type: 'out' as const }] : [])] : []))

                            let durationDisplay = '-'
                            if (dayLog?.duration && String(dayLog.duration).trim()) {
                              const durStr = String(dayLog.duration).trim()
                              if (durStr.includes(':')) { const [h, m] = durStr.split(':').map(Number); durationDisplay = `${h}h ${m}m` }
                              else { durationDisplay = `${durStr} hrs` }
                            } else if (dayLog?.work_hours && dayLog.work_hours > 0) {
                              const hrs = Math.floor(dayLog.work_hours); durationDisplay = `${hrs}h ${Math.round((dayLog.work_hours - hrs) * 60)}m`
                            } else if (hasInPunch && hasOutPunch) {
                              try { const [inH, inM] = firstPunch.split(':').map(Number); const [outH, outM] = lastPunch.split(':').map(Number); const diff = (outH * 60 + (outM || 0)) - (inH * 60 + (inM || 0)); if (diff > 0) durationDisplay = `${Math.floor(diff / 60)}h ${diff % 60}m` } catch (_) { }
                            }

                            const formattedFullDate = new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })

                            return (
                              <div
                                key={d}
                                onClick={() => {
                                  const nextStatus = cycleAttendanceStatus(status)
                                  setSimulatedStatuses((prev) => ({ ...prev, [d]: nextStatus }))
                                  setCalendarHoverCard((prev: any) =>
                                    prev && prev.data?.date === d
                                      ? {
                                          ...prev,
                                          data: {
                                            ...prev.data,
                                            displayStatus:
                                              nextStatus === '1/2P' ? '½P' : nextStatus === '3/4P' ? '¾P' : nextStatus,
                                            isSimulated: true,
                                          },
                                        }
                                      : prev
                                  )
                                }}
                                onMouseEnter={(e) => {
                                  if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(hover: none)').matches) return
                                  const rect = e.currentTarget.getBoundingClientRect()
                                  const placement = rect.top < 230 ? 'bottom' : 'top'
                                  setCalendarHoverCard({
                                    x: rect.left + rect.width / 2,
                                    y: placement === 'top' ? rect.top - 8 : rect.bottom + 8,
                                    placement,
                                    data: {
                                      date: d,
                                      formattedDate: formattedFullDate,
                                      displayStatus: displayLabel,
                                      firstPunch,
                                      lastPunch,
                                      hasInPunch,
                                      hasOutPunch,
                                      duration: durationDisplay,
                                      punches: dayPunchesList,
                                      isSimulated: isSimulatedCell
                                    }
                                  })
                                }}
                                onMouseLeave={() => setCalendarHoverCard(null)}
                                title="Click to cycle status for salary simulation (read-only)"
                                className={`group relative rounded-xl sm:rounded-2xl border flex flex-col min-h-[46px] sm:min-h-[58px] shadow-xs transition-all p-1 sm:p-1.5 items-center justify-between cursor-pointer sm:hover:scale-[1.03] sm:hover:ring-2 sm:hover:ring-blue-400/50 dark:sm:hover:ring-white/30 ${isSimulatedCell ? 'ring-2 ring-cyan-400/80 dark:ring-cyan-400/70' : ''} ${color}`}
                              >
                                {isSimulatedCell && (
                                  <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-cyan-500" title="Simulated status" />
                                )}
                                <span className="text-[9px] sm:text-[10px] font-mono opacity-75 leading-none">{dayNum}</span>
                                <span className="font-bold text-[10px] sm:text-[11px] leading-tight flex-1 flex items-center justify-center text-center">{displayLabel}</span>
                                {hasInPunch ? (
                                  hasOutPunch ? (
                                    <>
                                      <span className="hidden sm:inline-block text-[8px] font-mono opacity-80 leading-none truncate max-w-full tracking-tighter">{firstPunch.substring(0, 5)} - {lastPunch.substring(0, 5)}</span>
                                      <span className="sm:hidden w-1.5 h-1.5 rounded-full bg-current opacity-70 mb-0.5" />
                                    </>
                                  ) : (
                                    <>
                                      <span className="hidden sm:inline-block text-[7.5px] font-mono text-amber-600/90 dark:text-amber-400/90 font-semibold leading-none truncate max-w-full tracking-tight">{firstPunch.substring(0, 5)} - No Out</span>
                                      <span className="sm:hidden w-1.5 h-1.5 rounded-full bg-amber-500 mb-0.5" />
                                    </>
                                  )
                                ) : (
                                  <span className="text-[8px] opacity-0 select-none hidden sm:inline-block">-</span>
                                )}
                              </div>
                            )
                          })

                          return [...paddingCells, ...dateCells]
                        })()}
                      </div>

                      {/* Calendar Legend */}
                      <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 dark:border-white/5 text-[10.5px] text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                          <span>Present (P)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                          <span>Half Day (HD/½P)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                          <span>Absent (A)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                          <span>Holiday (H)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span>
                          <span>Casual (CL)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                          <span>Privilege (PL)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-slate-400"></span>
                          <span>Pre-DOJ (-)</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2 (RIGHT): ADVANCE LEAVE TRACKER */}
                  {employeeViewTab === 'leave_tracker' && (
                    <AdvanceLeaveTrackerView
                      user={user}
                      store={store}
                      processed={processed}
                      showToast={showToast}
                      onAddLeave={handleAdvancedLeaveRequest}
                    />
                  )}

                  {/* TAB 3 (LEFT): BIOMETRIC PUNCH RECORDS + LEAVE ALLOCATIONS */}
                  {employeeViewTab === 'biometric' && (
                    <div className="space-y-6">
                      {/* Biometric Daily Punch Records Table */}
                      <div id="employee-biometric-records" className="bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-white/10 rounded-3xl p-6 shadow-sm space-y-4 h-[560px] flex flex-col overflow-hidden">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-white/5 pb-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-xl bg-[#304FFE]/10 dark:bg-[#304FFE]/20 text-[#304FFE] dark:text-[#60a5fa] flex items-center justify-center font-bold">
                              <Clock className="w-4 h-4" />
                            </div>
                            <div>
                              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Biometric Punch Records</h3>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">Exact clock-in, clock-out and duration details for {store.selectedMonth}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <MonthNavigator />
                          </div>
                        </div>

                        <div className="overflow-x-auto overflow-y-auto flex-1 min-h-0 rounded-xl">
                          <table className="w-full text-left text-[12px]">
                            <thead className="sticky top-0 z-10 bg-slate-50/90 dark:bg-[#161d2f] backdrop-blur-md">
                              <tr className="border-b border-slate-200/80 dark:border-white/10 text-slate-500 dark:text-slate-400 font-semibold">
                                <th className="py-2.5 px-3">Date</th>
                                <th className="py-2.5 px-3">Day</th>
                                <th className="py-2.5 px-3 text-center">First Punch (In)</th>
                                <th className="py-2.5 px-3 text-center">Last Punch (Out)</th>
                                <th className="py-2.5 px-3 text-center">Duration</th>
                                <th className="py-2.5 px-3 text-right">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-medium text-slate-700 dark:text-slate-300">
                              {processed.allDates && processed.allDates.length > 0 ? (
                                processed.allDates
                                  .filter((dStr: string) => {
                                    const cutoff = processed.lastRecordedDateStr || new Date().toLocaleDateString('en-CA');
                                    return dStr <= cutoff;
                                  })
                                  .map((dStr: string) => {
                                    const dayLog = empDailyLogs.find((l: any) => l.date === dStr)
                                    const rawStatus = (matrixRow && matrixRow[dStr] !== undefined)
                                      ? matrixRow[dStr]
                                      : (emp && emp[dStr] !== undefined ? emp[dStr] : (dayLog?.status || '-'))
                                    const isSep17or18 = dStr.endsWith('-09-17') || dStr.endsWith('-09-18');
                                    const hasRealData = dayLog && (
                                      (dayLog.first_punch && dayLog.first_punch !== '00:00:00') ||
                                      (dayLog.in_time && dayLog.in_time !== '00:00:00') ||
                                      (dayLog.duration && dayLog.duration !== '00:00' && dayLog.duration !== '0' && dayLog.duration !== 0) ||
                                      (dayLog.status && !['absent', 'a', 'ald', '-', 'unrecorded'].includes(String(dayLog.status).toLowerCase()))
                                    );

                                    const status = (isSep17or18 && !hasRealData)
                                      ? '-'
                                      : (rawStatus === '-' || rawStatus === 'UNRECORDED')
                                        ? '-'
                                        : (['P', '3/4P', '1/2P', 'HD', 'WO', 'H', 'PL', 'CL', 'SL'].includes(rawStatus)
                                          ? rawStatus
                                          : (rawStatus === 'A' && isSep17or18 ? '-' : resolveAttendanceStatus(rawStatus, dStr, emp?.doj || matrixRow?.doj || null, dayLog?.duration, processed?.lastRecordedDateStr)))
                                    const dateObj = new Date(dStr + 'T00:00:00')
                                    const dayOfWeek = dateObj.toLocaleDateString('en-US', { weekday: 'short' })
                                    const isSunday = dateObj.getDay() === 0

                                    const hasIn = dayLog && dayLog.first_punch && dayLog.first_punch !== '00:00:00'
                                    const hasOut = dayLog && dayLog.last_punch && dayLog.last_punch !== '00:00:00' && dayLog.last_punch !== dayLog.first_punch
                                    const rowHasPunches = !!(dayLog && dayLog.first_punch && dayLog.first_punch !== '00:00:00') && status !== 'A'

                                    return (
                                      <tr key={dStr} id={`emp-punch-row-${dStr}`} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors duration-300 rounded-lg">
                                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900 dark:text-white">
                                          {rowHasPunches ? (
                                            <button
                                              onClick={() => setSelectedPunchDay({ dateStr: dStr, dayLog, status })}
                                              className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline underline-offset-2 cursor-pointer transition-colors"
                                              title="View punch details"
                                            >
                                              {dStr}
                                            </button>
                                          ) : (
                                            dStr
                                          )}
                                        </td>
                                        <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">
                                          <span className={isSunday ? 'text-rose-600 font-bold' : ''}>{dayOfWeek}</span>
                                        </td>
                                        <td className="py-2.5 px-3 text-center font-mono">
                                          {hasIn ? (
                                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{dayLog.first_punch.substring(0, 5)}</span>
                                          ) : (
                                            <span className="text-slate-400 dark:text-slate-600">—</span>
                                          )}
                                        </td>
                                        <td className="py-2.5 px-3 text-center font-mono">
                                          {hasIn && !hasOut ? (
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20">
                                              No punch out time
                                            </span>
                                          ) : hasOut ? (
                                            <span className="text-blue-600 dark:text-blue-400 font-semibold">{dayLog.last_punch.substring(0, 5)}</span>
                                          ) : (
                                            <span className="text-slate-400 dark:text-slate-600">—</span>
                                          )}
                                        </td>
                                        <td className="py-2.5 px-3 text-center font-mono text-slate-600 dark:text-slate-400">
                                          {dayLog?.duration || '—'}
                                        </td>
                                        <td className="py-2.5 px-3 text-right">
                                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${status === 'P' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400' :
                                            status === '3/4P' ? 'bg-orange-50 text-orange-800 border border-orange-300 dark:bg-orange-500/20 dark:text-orange-400 dark:border-orange-500/30' :
                                              status === 'H' ? 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-500/10 dark:text-blue-400' :
                                                status === 'WO' ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-400' :
                                                  status === 'A' ? 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-400' :
                                                    status === '1/2P' || status === 'HD' ? 'bg-yellow-50 text-yellow-800 border border-yellow-300 dark:bg-yellow-500/20 dark:text-yellow-300 dark:border-yellow-500/30' :
                                                      'bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-400'
                                            }`}>
                                            {status === '3/4P' ? '¾P' : (status === '1/2P' ? '½P' : status)}
                                          </span>
                                        </td>
                                      </tr>
                                    )
                                  })
                              ) : (
                                <tr>
                                  <td colSpan={6} className="py-6 text-center text-slate-400 font-normal">No punch records found for this month</td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Leave Allocation Records */}
                      {empLeavesList.length > 0 && (
                        <div className="bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-white/10 rounded-3xl p-6 shadow-sm space-y-4">
                          <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 border-b border-slate-100 dark:border-white/5 pb-2">
                            Leave Allocation Records
                          </h3>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-[12px]">
                              <thead>
                                <tr className="border-b border-slate-200 dark:border-white/5 text-slate-500 dark:text-slate-400 font-semibold">
                                  <th className="py-2">Date</th>
                                  <th className="py-2 text-center">Type</th>
                                  <th className="py-2 text-center">Value</th>
                                  <th className="py-2 text-right">Method</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-medium text-slate-700 dark:text-slate-300">
                                {empLeavesList.map((l: any, i: any) => (
                                  <tr key={i}>
                                    <td className="py-2.5 font-mono">{l.date}</td>
                                    <td className="py-2.5 text-center font-bold text-slate-900 dark:text-white">{l.type}</td>
                                    <td className="py-2.5 text-center font-bold text-slate-800 dark:text-slate-200">{l.value}</td>
                                    <td className="py-2.5 text-right">
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${l.method === 'Auto Priority' ? 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-500/10 dark:text-blue-400' : 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400'
                                        }`}>{l.method}</span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>

                {/* Day Punch Detail Popup */}
                {selectedPunchDay && (() => {
                  const log = selectedPunchDay.dayLog || {};
                  const rawTimes: string[] = (log.all_punches && log.all_punches.length > 0)
                    ? log.all_punches
                    : [log.first_punch, log.last_punch].filter((t: any) => t && t !== '00:00:00');
                  const mins = rawTimes.map(punchTimeToMinutes);
                  const norm = (d: number | null) => (d == null ? 0 : (d < 0 ? d + 1440 : d));
                  const pairs: { pin: string; pout: string; dur: number }[] = [];
                  for (let i = 0; i + 1 < rawTimes.length; i += 2) {
                    pairs.push({ pin: rawTimes[i], pout: rawTimes[i + 1], dur: norm(mins[i + 1]! - mins[i]!) });
                  }
                  const dangling = rawTimes.length % 2 === 1 ? rawTimes[rawTimes.length - 1] : null;
                  const breaks: { from: string; to: string; dur: number }[] = [];
                  for (let i = 1; i + 1 < rawTimes.length; i += 2) {
                    breaks.push({ from: rawTimes[i], to: rawTimes[i + 1], dur: norm(mins[i + 1]! - mins[i]!) });
                  }
                  const netWork = pairs.reduce((s, p) => s + p.dur, 0);
                  const totalBreak = breaks.reduce((s, b) => s + b.dur, 0);
                  const span = rawTimes.length > 1 ? norm(mins[mins.length - 1]! - mins[0]!) : 0;
                  const short = (t: string) => String(t).substring(0, 5);
                  return createPortal(
                    <div
                      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
                      onClick={() => setSelectedPunchDay(null)}
                    >
                      <div
                        className="w-full max-w-sm bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-white/10 rounded-3xl p-5 shadow-2xl space-y-4 max-h-[80vh] overflow-y-auto"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-3">
                          <div>
                            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 font-mono">{selectedPunchDay.dateStr}</h3>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {log.day || ''} · {rawTimes.length} punch{rawTimes.length !== 1 ? 'es' : ''} · Status {selectedPunchDay.status}
                            </p>
                          </div>
                          <button
                            onClick={() => setSelectedPunchDay(null)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 transition-colors cursor-pointer"
                            aria-label="Close"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Work sessions */}
                        <div className="space-y-2">
                          <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Work Sessions</h4>
                          {pairs.map((p, i) => (
                            <div key={i} className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/60 dark:border-emerald-500/20">
                              <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                                <span className="text-emerald-600 dark:text-emerald-400">In {short(p.pin)}</span>
                                <span className="text-slate-400 mx-1">→</span>
                                <span className="text-blue-600 dark:text-blue-400">Out {short(p.pout)}</span>
                              </span>
                              <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{formatMinutesDuration(p.dur)}</span>
                            </div>
                          ))}
                          {dangling && (
                            <div className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20">
                              <span className="font-mono font-semibold text-amber-700 dark:text-amber-300">In {short(dangling)} → no punch-out</span>
                              <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">OPEN</span>
                            </div>
                          )}
                        </div>

                        {/* Breaks */}
                        {breaks.length > 0 && (
                          <div className="space-y-2">
                            <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Breaks</h4>
                            {breaks.map((b, i) => (
                              <div key={i} className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/5">
                                <span className="font-mono text-slate-500 dark:text-slate-400">Break {i + 1}: {short(b.from)} → {short(b.to)}</span>
                                <span className="font-mono font-bold text-slate-600 dark:text-slate-300">{formatMinutesDuration(b.dur)}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Totals */}
                        <div className="grid grid-cols-3 gap-2 pt-1">
                          <div className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 text-center">
                            <div className="text-[9px] font-bold uppercase tracking-wider text-blue-500">Net Work</div>
                            <div className="font-mono font-black text-sm text-blue-700 dark:text-blue-300">{formatMinutesDuration(netWork)}</div>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/5 text-center">
                            <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Breaks</div>
                            <div className="font-mono font-black text-sm text-slate-600 dark:text-slate-300">{formatMinutesDuration(totalBreak)}</div>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/5 text-center">
                            <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Span</div>
                            <div className="font-mono font-black text-sm text-slate-600 dark:text-slate-300">{formatMinutesDuration(span)}</div>
                          </div>
                        </div>
                      </div>
                    </div>,
                    document.body
                  );
                })()}

              </>
            )}
          </main>
        </div>

        {/* Liquid Prism Navigation: Floating Bottom Pill Dock on Mobile or when toggled to bottom dock */}
        <div className={employeeNavLayout === 'sidebar' ? 'block md:hidden' : 'block'}>
          <LiquidPrismNav
            activeTab={employeeViewTab}
            onChangeTab={handleEmployeeTabChange}
            layout="bottom"
            onToggleLayout={toggleEmployeeNavLayout}
            empName={emp?.emp_name}
            empId={emp?.emp_code || emp?.emp_id}
            department={emp?.department}
          />
        </div>

        {/* Global User Profile Modal for Employee */}
        <UserProfileModal
          isOpen={isProfileOpen}
          onClose={() => setIsProfileOpen(false)}
          user={user}
          processed={processed}
          store={store}
          isDark={isDark}
          toggleTheme={toggleTheme}
          onSignOut={() => {
            setIsProfileOpen(false)
            setUser(null)
            setSelectedEmployee(null)
            setLoginForm({ email: '', password: '' })
            showToast("Logged out successfully", "success")
          }}
        />

        {/* Floating Hover Card Portal for Daily Calendar Grid: 100% immune to clipping */}
        {calendarHoverCard && employeeViewTab === 'attendance' && createPortal(
          <div
            style={{
              position: 'fixed',
              left: `${Math.max(130, Math.min(window.innerWidth - 130, calendarHoverCard.x))}px`,
              top: `${calendarHoverCard.y}px`,
              transform: calendarHoverCard.placement === 'top' ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
              zIndex: 99999,
              pointerEvents: 'none'
            }}
            className="w-[250px] p-3 rounded-2xl shadow-2xl backdrop-blur-xl border text-left cursor-default transition-all duration-150 bg-white dark:bg-[#111726] text-slate-800 dark:text-slate-100 border-slate-200/90 dark:border-white/10 shadow-slate-900/15 dark:shadow-black/80"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-1.5 pb-2 border-b border-slate-100 dark:border-white/10">
              <div className="flex items-center gap-1.5 min-w-0">
                <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-400 shrink-0" />
                <span className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                  {calendarHoverCard.data.formattedDate}
                </span>
              </div>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold font-mono border shrink-0 ${calendarHoverCard.data.displayStatus === 'P' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30' :
                calendarHoverCard.data.displayStatus === '3/4P' || calendarHoverCard.data.displayStatus === '¾P' ? 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-500/30' :
                  calendarHoverCard.data.displayStatus === '1/2P' || calendarHoverCard.data.displayStatus === '½P' || calendarHoverCard.data.displayStatus === 'HD' ? 'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-500/20 dark:text-yellow-300 dark:border-yellow-500/30' :
                    calendarHoverCard.data.displayStatus === 'A' ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30' :
                      calendarHoverCard.data.displayStatus === 'WO' || calendarHoverCard.data.displayStatus === 'H' ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30' :
                        calendarHoverCard.data.displayStatus === 'PL' ? 'bg-emerald-100 text-emerald-800 border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30' :
                          calendarHoverCard.data.displayStatus === 'CL' ? 'bg-purple-100 text-purple-800 border-purple-400 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/30' :
                            calendarHoverCard.data.displayStatus === 'SL' ? 'bg-amber-100 text-amber-800 border-amber-400 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30' :
                              'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-white/10'
                }`}>
                {calendarHoverCard.data.displayStatus}
              </span>
            </div>

            {/* Details */}
            <div className="py-2 space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-sans text-[11px]">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span> Punch In:
                </span>
                <span className={`font-mono font-bold ${calendarHoverCard.data.firstPunch ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}>
                  {calendarHoverCard.data.firstPunch || '--:--'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-sans text-[11px]">
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span> Punch Out:
                </span>
                {calendarHoverCard.data.hasOutPunch ? (
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{calendarHoverCard.data.lastPunch}</span>
                ) : calendarHoverCard.data.hasInPunch ? (
                  <span className="text-[10px] text-rose-500 dark:text-rose-400 font-medium italic">No punch out</span>
                ) : (
                  <span className="font-mono text-slate-400 dark:text-slate-500">--:--</span>
                )}
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/10">
                <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-sans text-[11px]">
                  <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400 shrink-0" /> Duration:
                </span>
                <span className={`font-mono font-bold ${calendarHoverCard.data.duration !== '-' ? 'text-sky-700 dark:text-cyan-400' : 'text-slate-400 dark:text-slate-500'}`}>
                  {calendarHoverCard.data.duration}
                </span>
              </div>
            </div>

            {/* Multi-Punch preview if > 2 punches */}
            {calendarHoverCard.data.punches && calendarHoverCard.data.punches.length > 2 && (
              <div className="pt-2 border-t border-slate-100 dark:border-white/10">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[9.5px] uppercase tracking-wider font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                    All Punches ({calendarHoverCard.data.punches.length})
                  </span>
                  <span className="text-[9px] text-slate-500 dark:text-slate-400 font-sans">Multi-Punch Day</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {calendarHoverCard.data.punches.map((p: any, pIdx: number) => (
                    <span
                      key={pIdx}
                      className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold border ${p.type === 'in'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                        : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
                        }`}
                    >
                      {p.time.substring(0, 5)} {p.type.toUpperCase()}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Footer click hint */}
            <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-[9.5px] text-slate-500 dark:text-slate-400 font-sans">
              <span>Click cell to cycle status (what-if)</span>
              {calendarHoverCard.data.isSimulated ? (
                <span className="text-cyan-600 dark:text-cyan-400 font-bold">Simulated</span>
              ) : (
                <span className="text-indigo-600 dark:text-indigo-400 font-bold">↻</span>
              )}
            </div>
          </div>,
          document.body
        )}

        {/* Footer */}
        <footer className="px-6 py-4 text-center border-t border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#1c1b1e] text-[11px] text-slate-500 dark:text-slate-400">
          <span>Autocrat Engineers</span> • <span>Leave Tracker v1.2</span>
        </footer>
      </div>
    )
  }


  return (
    <div className="min-h-screen flex text-slate-800 dark:text-slate-100 font-sans selection:bg-[#3b5bfd]/25 selection:text-[#3b5bfd] bg-[#e8edf5] dark:bg-[#0b0f19] overflow-x-hidden transition-colors duration-200">
      {/* Startup & Page Transition Loader: Minimal Bottom Loading Bar */}
      {(isAppStarting || isPageLoading) && (
        <MinimalBottomLoader
          label={isAppStarting ? "Loading Application" : loaderLabel}
          onComplete={() => {
            if (isAppStarting) setIsAppStarting(false)
            if (isPageLoading) handleLoaderComplete()
          }}
        />
      )}
      {/* --- DESKTOP COLLAPSIBLE SIDEBAR (MD Screens & Up) --- */}
      <aside
        onMouseEnter={() => setIsSidebarHovered(true)}
        onMouseLeave={() => setIsSidebarHovered(false)}
        className={`hidden md:flex fixed top-0 left-0 bottom-0 z-40 bg-white dark:bg-[#111726] border-r border-slate-200/80 dark:border-white/10 flex-col justify-between shadow-lg dark:shadow-2xl dark:shadow-black/70 overflow-hidden text-slate-700 dark:text-slate-300 transition-[width,background-color,border-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[width] ${isSidebarExpanded ? 'w-[260px]' : 'w-[72px]'}`}
      >
        <div>
          {/* Centered Top Brand Header */}
          <div className="bg-white/80 dark:bg-[#0e1422]/90 backdrop-blur-md p-3 flex flex-col items-center justify-center min-h-[92px] border-b border-slate-200/80 dark:border-white/5 relative overflow-hidden text-center transition-colors duration-200">
            <div className="h-10 px-2.5 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center shadow-sm overflow-hidden mx-auto flex-shrink-0 relative z-10">
              <img src="/autocrat-official-logo.jpg" alt="Autocrat Engineers Logo" className="h-7 w-auto object-contain brightness-105" />
            </div>
            <div className={`transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col items-center mt-1.5 gap-1.5 overflow-hidden ${isSidebarExpanded ? 'opacity-100 max-h-16' : 'opacity-0 max-h-0 pointer-events-none'}`}>
              <p className="text-[11px] text-[#304FFE] dark:text-[#536dfe] font-bold tracking-wider uppercase text-center leading-none whitespace-nowrap">
                Leave Tracker
              </p>
              <button
                onClick={toggleSidebarLock}
                className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] shadow-sm ${isSidebarLocked
                  ? 'bg-[#304FFE] text-white border border-[#536dfe]'
                  : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-white hover:bg-slate-300 dark:hover:bg-white/20 border border-slate-300 dark:border-white/20'
                  }`}
                title={isSidebarLocked ? "Sidebar Locked Open (Click to unlock)" : "Lock Sidebar Open (Pin expanded)"}
              >
                {isSidebarLocked ? <Lock className="w-3.5 h-3.5 text-white" /> : <Unlock className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Navigation Menu List */}
          <nav className="py-3 space-y-1">
            {/* 1. Dashboard (Matrix) */}
            <button
              onClick={() => navigateWithLoader(() => changeTabWithDirection('matrix'), 'Loading Dashboard')}
              className={`w-full flex items-center gap-3.5 px-4 py-3 text-left transition-colors duration-150 ${activeTab === 'matrix' && mainView === 'dashboard' ? 'erp-nav-item active' : 'erp-nav-item'}`}
              title="Dashboard & Attendance Matrix"
            >
              <div className="w-6 flex items-center justify-center flex-shrink-0">
                <LayoutGrid className="w-5 h-5" />
              </div>
              <div className={`flex-1 min-w-0 flex items-center justify-between overflow-hidden transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${isSidebarExpanded ? 'opacity-100 max-w-[180px] translate-x-0' : 'opacity-0 max-w-0 -translate-x-2 pointer-events-none'}`}>
                <div>
                  <div className="text-[13px] font-semibold leading-none text-slate-800 dark:text-slate-200">Dashboard</div>
                  <div className="text-[10px] text-slate-400 mt-1 font-normal">Attendance Matrix & Logs</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 opacity-60 flex-shrink-0" />
              </div>
            </button>

            {/* Resigned Staff */}
            <button
              onClick={() => navigateWithLoader(() => changeTabWithDirection('resigned'), 'Loading Separated Personnel')}
              className={`w-full flex items-center gap-3.5 px-4 py-3 text-left transition-colors duration-150 ${activeTab === 'resigned' && mainView === 'dashboard' ? 'erp-nav-item active' : 'erp-nav-item'}`}
              title="Resigned Personnel Directory"
            >
              <div className="w-6 flex items-center justify-center flex-shrink-0">
                <UserMinus className="w-5 h-5 text-rose-400" />
              </div>
              <div className={`flex-1 min-w-0 flex items-center justify-between overflow-hidden transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${isSidebarExpanded ? 'opacity-100 max-w-[180px] translate-x-0' : 'opacity-0 max-w-0 -translate-x-2 pointer-events-none'}`}>
                <div>
                  <div className="text-[13px] font-semibold leading-none text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <span>Resigned Staff</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30">
                      {resignedEmployeesCount}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1 font-normal">Separated Personnel</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 opacity-60 flex-shrink-0" />
              </div>
            </button>

            {/* 2. Import & Export / Calculations Export */}
            <button
              onClick={() => navigateWithLoader(() => setMainView('import_export'), 'Loading Export & Calculations')}
              className={`w-full flex items-center gap-3.5 px-4 py-3 text-left transition-colors duration-150 ${mainView === 'import_export' ? 'erp-nav-item active' : 'erp-nav-item'}`}
              title="Export Calculations.xlsx from Database"
            >
              <div className="w-6 flex items-center justify-center flex-shrink-0">
                <FileSpreadsheet className="w-5 h-5 text-emerald-500" />
              </div>
              <div className={`flex-1 min-w-0 flex items-center justify-between overflow-hidden transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${isSidebarExpanded ? 'opacity-100 max-w-[180px] translate-x-0' : 'opacity-0 max-w-0 -translate-x-2 pointer-events-none'}`}>
                <div>
                  <div className="text-[13px] font-semibold leading-none text-slate-800 dark:text-slate-200">Import & Export</div>
                  <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold">Calculations.xlsx Export</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 opacity-60 flex-shrink-0" />
              </div>
            </button>

            {SecurityGates.canManageLeaves(user) && (
              <>
                <div className="my-2 border-t border-slate-200 dark:border-white/5 mx-3"></div>

                {/* 3. Column Mapping */}
                <button
                  onClick={() => setShowMappingPanel(!showMappingPanel)}
                  className={`w-full flex items-center gap-3.5 px-4 py-3 text-left transition-colors duration-150 ${showMappingPanel ? 'erp-nav-item active' : 'erp-nav-item'}`}
                  title="Configure Column Mapping"
                >
                  <div className="w-6 flex items-center justify-center flex-shrink-0">
                    <SlidersHorizontal className="w-5 h-5" />
                  </div>
                  <div className={`flex-1 min-w-0 flex items-center justify-between overflow-hidden transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${isSidebarExpanded ? 'opacity-100 max-w-[180px] translate-x-0' : 'opacity-0 max-w-0 -translate-x-2 pointer-events-none'}`}>
                    <div>
                      <div className="text-[13px] font-semibold leading-none text-slate-800 dark:text-slate-200">Column Mapping</div>
                      <div className="text-[10px] text-slate-400 mt-1 font-normal">Auto-detect & Presets</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 opacity-60 flex-shrink-0" />
                  </div>
                </button>

                {/* 4. HR Config & Rules */}
                <button
                  onClick={() => setShowSettings(!showSettings)}
                  className={`w-full flex items-center gap-3.5 px-4 py-3 text-left transition-colors duration-150 ${showSettings ? 'erp-nav-item active' : 'erp-nav-item'}`}
                  title="Configure HR Rules & Working Hours"
                >
                  <div className="w-6 flex items-center justify-center flex-shrink-0">
                    <Settings2 className="w-5 h-5" />
                  </div>
                  <div className={`flex-1 min-w-0 flex items-center justify-between overflow-hidden transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${isSidebarExpanded ? 'opacity-100 max-w-[180px] translate-x-0' : 'opacity-0 max-w-0 -translate-x-2 pointer-events-none'}`}>
                    <div>
                      <div className="text-[13px] font-semibold leading-none text-slate-800 dark:text-slate-200">Settings</div>
                      <div className="text-[10px] text-slate-400 mt-1 font-normal">Late &amp; Shift Rules</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 opacity-60 flex-shrink-0" />
                  </div>
                </button>
              </>
            )}

            {/* 5. Leave Approval (for HR / Admin / HOD) OR Open Folder */}
            {isApprover ? (
              <button
                onClick={() => navigateWithLoader(() => setMainView('leave_approvals'), 'Loading Leave Approvals')}
                className={`w-full flex items-center gap-3.5 px-4 py-3 text-left transition-colors duration-150 ${mainView === 'leave_approvals' ? 'erp-nav-item active' : 'erp-nav-item'}`}
                title="Review & Authorize Employee Leave Applications"
              >
                <div className="w-6 flex items-center justify-center flex-shrink-0 relative">
                  <ClipboardCheck className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
                  {pendingLeaveCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 flex h-3.5 min-w-[14px] px-1 items-center justify-center rounded-full bg-rose-500 text-[8.5px] font-bold text-white shadow-xs">
                      {pendingLeaveCount}
                    </span>
                  )}
                </div>
                <div className={`flex-1 min-w-0 flex items-center justify-between overflow-hidden transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${isSidebarExpanded ? 'opacity-100 max-w-[180px] translate-x-0' : 'opacity-0 max-w-0 -translate-x-2 pointer-events-none'}`}>
                  <div>
                    <div className="text-[13px] font-semibold leading-none text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <span>Leave Approval</span>
                      {pendingLeaveCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-rose-500/20 text-rose-500 dark:text-rose-300 font-bold border border-rose-500/30">
                          {pendingLeaveCount}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1 font-normal">Pending Requests</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 opacity-60 flex-shrink-0" />
                </div>
              </button>
            ) : (
              <button
                onClick={openFolderNative}
                className="w-full flex items-center gap-3.5 px-4 py-3 text-left erp-nav-item"
                title="Open Output Destination Folder"
              >
                <div className="w-6 flex items-center justify-center flex-shrink-0">
                  <FolderOpen className="w-5 h-5" />
                </div>
                <div className={`flex-1 min-w-0 flex items-center justify-between overflow-hidden transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${isSidebarExpanded ? 'opacity-100 max-w-[180px] translate-x-0' : 'opacity-0 max-w-0 -translate-x-2 pointer-events-none'}`}>
                  <div>
                    <div className="text-[13px] font-semibold leading-none text-slate-800 dark:text-slate-200">Open Folder</div>
                    <div className="text-[10px] text-slate-400 mt-1 font-normal">Explore Output Files</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 opacity-60 flex-shrink-0" />
                </div>
              </button>
            )}
          </nav>
        </div>

        {/* Bottom Profile Section */}
        <div className="border-t border-slate-200/80 dark:border-white/10 p-3 bg-slate-50 dark:bg-[#161d2f] transition-colors duration-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-500/10 dark:bg-blue-600/20 text-[#304FFE] dark:text-[#536dfe] border border-blue-500/20 dark:border-blue-500/30 flex items-center justify-center font-extrabold text-[13px] shadow-sm flex-shrink-0">
              {user?.name?.[0] || 'U'}
            </div>
            <div className={`overflow-hidden min-w-0 flex-1 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${isSidebarExpanded ? 'opacity-100 max-w-[150px]' : 'opacity-0 max-w-0 pointer-events-none'}`}>
              <div className="text-[12px] font-semibold text-slate-800 dark:text-slate-200 truncate">{user?.email}</div>
              <div className="text-[10px] text-amber-500 font-semibold uppercase tracking-wider">{user?.primaryRole || user?.role}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* --- MOBILE OVERLAY DRAWER (< md Screens) --- */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="md:hidden fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="md:hidden fixed top-0 left-0 bottom-0 z-50 w-[270px] bg-white dark:bg-[#111726] border-r border-slate-200 dark:border-white/10 flex flex-col justify-between shadow-2xl overflow-y-auto transition-colors duration-200"
            >
              <div>
                <div className="bg-gradient-to-tr from-[#03091e] via-[#09226e] to-[#1e46c7] backdrop-blur-md text-white p-3 flex items-center justify-between min-h-[72px] border-b border-white/10 relative overflow-hidden">
                  <HelicalWaterBackground />
                  <div className="flex-1 flex flex-col items-center justify-center text-center relative z-10">
                    <div className="h-9 px-2.5 rounded-xl bg-white flex items-center justify-center shadow-md overflow-hidden mx-auto">
                      <img src="/autocrat-official-logo.jpg" alt="Autocrat Engineers Logo" className="h-6 w-auto object-contain" />
                    </div>
                    <p className="text-[10px] text-blue-200 font-bold uppercase tracking-wider mt-1 text-center">Attendance System</p>
                  </div>
                  <button
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center flex-shrink-0 relative z-10"
                  >
                    <X className="w-5 h-5 text-white" />
                  </button>
                </div>

                <nav className="py-3 space-y-1">
                  <button
                    onClick={() => navigateWithLoader(() => { changeTabWithDirection('matrix'); setIsMobileMenuOpen(false) }, 'Loading Dashboard')}
                    className={`w-full flex items-center gap-3.5 px-4 py-3 text-left ${activeTab === 'matrix' && mainView === 'dashboard' ? 'erp-nav-item active' : 'erp-nav-item'}`}
                  >
                    <LayoutGrid className="w-5 h-5 flex-shrink-0" />
                    <div>
                      <div className="text-[13px] font-semibold">Dashboard</div>
                      <div className="text-[10px] text-slate-400">Attendance Matrix & Logs</div>
                    </div>
                  </button>

                  <button
                    onClick={() => navigateWithLoader(() => { changeTabWithDirection('leave_details'); setIsMobileMenuOpen(false) }, 'Loading Leave Details')}
                    className={`w-full flex items-center gap-3.5 px-4 py-3 text-left ${activeTab === 'leave_details' && mainView === 'dashboard' ? 'erp-nav-item active' : 'erp-nav-item'}`}
                  >
                    <Clock className="w-5 h-5 flex-shrink-0" />
                    <div className="flex-1 flex items-center justify-between">
                      <div>
                        <div className="text-[13px] font-semibold flex items-center gap-1.5">
                          <span>Leave Details</span>
                          {processed?.leaveDetails?.length > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-400 text-slate-900 font-extrabold">
                              {processed.leaveDetails.length}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">HR Leave Records & Deductions</div>
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => navigateWithLoader(() => { changeTabWithDirection('summary'); setIsMobileMenuOpen(false) }, 'Loading Summary Stats')}
                    className={`w-full flex items-center gap-3.5 px-4 py-3 text-left ${activeTab === 'summary' && mainView === 'dashboard' ? 'erp-nav-item active' : 'erp-nav-item'}`}
                  >
                    <Users className="w-5 h-5 flex-shrink-0" />
                    <div>
                      <div className="text-[13px] font-semibold">Summary Stats</div>
                      <div className="text-[10px] text-slate-400">Employee Totals & Pct</div>
                    </div>
                  </button>

                  <button
                    onClick={() => navigateWithLoader(() => { changeTabWithDirection('resigned'); setIsMobileMenuOpen(false) }, 'Loading Separated Personnel')}
                    className={`w-full flex items-center gap-3.5 px-4 py-3 text-left ${activeTab === 'resigned' && mainView === 'dashboard' ? 'erp-nav-item active' : 'erp-nav-item'}`}
                  >
                    <UserMinus className="w-5 h-5 flex-shrink-0 text-rose-400" />
                    <div className="flex-1 flex items-center justify-between">
                      <div>
                        <div className="text-[13px] font-semibold flex items-center gap-1.5">
                          <span>Resigned Staff</span>
                          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-500/20 text-rose-300 font-extrabold border border-rose-500/30">
                            {resignedEmployeesCount}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400">Separated Personnel Records</div>
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => navigateWithLoader(() => { setMainView('import_export'); setIsMobileMenuOpen(false) }, 'Loading Export & Calculations')}
                    className={`w-full flex items-center gap-3.5 px-4 py-3 text-left ${mainView === 'import_export' ? 'erp-nav-item active' : 'erp-nav-item'}`}
                  >
                    <FileSpreadsheet className="w-5 h-5 flex-shrink-0 text-emerald-500" />
                    <div>
                      <div className="text-[13px] font-semibold">Import & Export</div>
                      <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">Calculations.xlsx Export</div>
                    </div>
                  </button>

                  {SecurityGates.canManageLeaves(user) && (
                    <>
                      <div className="my-2 border-t border-slate-100 dark:border-white/5 mx-3"></div>

                      <button
                        onClick={() => { setShowMappingPanel(!showMappingPanel); setIsMobileMenuOpen(false) }}
                        className={`w-full flex items-center gap-3.5 px-4 py-3 text-left ${showMappingPanel ? 'erp-nav-item active' : 'erp-nav-item'}`}
                      >
                        <SlidersHorizontal className="w-5 h-5 flex-shrink-0" />
                        <div>
                          <div className="text-[13px] font-semibold">Column Mapping</div>
                          <div className="text-[10px] text-slate-400">Auto-detect & Presets</div>
                        </div>
                      </button>

                      <button
                        onClick={() => { setShowSettings(!showSettings); setIsMobileMenuOpen(false) }}
                        className={`w-full flex items-center gap-3.5 px-4 py-3 text-left ${showSettings ? 'erp-nav-item active' : 'erp-nav-item'}`}
                      >
                        <Settings2 className="w-5 h-5 flex-shrink-0" />
                        <div>
                          <div className="text-[13px] font-semibold">Config & Rules</div>
                          <div className="text-[10px] text-slate-400">HR Policies & Holidays</div>
                        </div>
                      </button>
                    </>
                  )}

                  {isApprover ? (
                    <button
                      onClick={() => { navigateWithLoader(() => setMainView('leave_approvals'), 'Loading Leave Approvals'); setIsMobileMenuOpen(false); }}
                      className={`w-full flex items-center gap-3.5 px-4 py-3 text-left ${mainView === 'leave_approvals' ? 'erp-nav-item active' : 'erp-nav-item'}`}
                    >
                      <div className="relative">
                        <ClipboardCheck className="w-5 h-5 flex-shrink-0 text-[#304FFE] dark:text-[#536dfe]" />
                        {pendingLeaveCount > 0 && (
                          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 flex items-center justify-between">
                        <div>
                          <div className="text-[13px] font-semibold">Leave Approval</div>
                          <div className="text-[10px] text-slate-400">Review & Authorize</div>
                        </div>
                        {pendingLeaveCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-rose-500/20 text-rose-500 dark:text-rose-300 font-bold">
                            {pendingLeaveCount} pending
                          </span>
                        )}
                      </div>
                    </button>
                  ) : (
                    <button
                      onClick={() => { openFolderNative(); setIsMobileMenuOpen(false) }}
                      className="w-full flex items-center gap-3.5 px-4 py-3 text-left erp-nav-item"
                    >
                      <FolderOpen className="w-5 h-5 flex-shrink-0" />
                      <div>
                        <div className="text-[13px] font-semibold">Open Folder</div>
                        <div className="text-[10px] text-slate-400">Explore Output Files</div>
                      </div>
                    </button>
                  )}
                </nav>
              </div>

              <div className="border-t border-slate-200 dark:border-white/10 p-3 bg-slate-50 dark:bg-[#161d2f] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-9 h-9 rounded-full bg-[#304FFE] text-white flex items-center justify-center font-extrabold text-[12px] flex-shrink-0 shadow-sm">
                      {user?.name?.[0] || 'U'}
                    </div>
                    <div className="overflow-hidden">
                      <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100 truncate">{user?.email}</div>
                      <div className="text-[10px] text-amber-500 font-semibold uppercase">{user?.primaryRole || user?.role}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => { setUser(null); setIsMobileMenuOpen(false); setLoginForm({ email: '', password: '' }); showToast("Logged out successfully", "success") }}
                    className="p-1.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 transition-colors flex-shrink-0"
                    title="Sign Out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/10">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    {isDark ? 'Night Mode' : 'Day Mode'}
                  </span>
                  <DayNightSwitch checked={isDark} onChange={toggleTheme} id="mobile-theme-switch" />
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* --- MAIN WORKSPACE CONTAINER WITH RESPONSIVE MARGIN --- */}
      <div
        className={`flex-1 flex flex-col min-w-0 min-h-screen w-full bg-[#e8edf5] dark:bg-[#0b0f19] transition-[margin-left,background-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${isMobileScreen ? 'ml-0' : isSidebarLocked ? 'ml-[260px]' : 'ml-[72px]'
          }`}
      >
        {/* Top Header Action Bar */}
        <header className="sticky top-0 z-30 px-4 sm:px-6 py-3 flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-[#111726]/85 backdrop-blur-xl shadow-xs dark:shadow-lg text-slate-800 dark:text-slate-200 transition-colors duration-200">
          <div className="flex items-center gap-3">
            {/* Hamburger Button for Mobile (< md) */}
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 flex items-center justify-center border border-slate-200 dark:border-white/10"
              title="Open Navigation Menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Attendance</h1>
            {isDbConnected ? (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 shadow-xs" title={`Connected to ${dbStatus?.database || 'AUTOCRAT ENGINEERS'} (${dbStatus?.attendance_logs_count?.toLocaleString() || '128k'} logs)`}>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                DB Connected
              </span>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400 border border-slate-200 dark:border-white/10">
                Offline Cache
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {/* Global Search Bar Trigger (User Pill Style with Ctrl+K) */}
            <button
              type="button"
              onClick={() => setIsGlobalSearchOpen(true)}
              className="h-9 sm:h-10 px-3 sm:px-4 bg-gradient-to-r from-[#304FFE] to-[#3b5bfd] hover:brightness-110 active:scale-95 shadow-[0_2px_14px_rgba(48,79,254,0.35)] hover:shadow-[0_4px_20px_rgba(48,79,254,0.5)] rounded-full flex items-center gap-2.5 text-white transition-all duration-200 cursor-pointer select-none group"
              title="Global Search & Open Detailed View (Ctrl + K)"
            >
              <div className="flex items-center justify-center fill-white transition-transform group-hover:scale-110 duration-200">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  id="Isolation_Mode"
                  data-name="Isolation Mode"
                  viewBox="0 0 24 24"
                  width="17"
                  height="17"
                  className="fill-white"
                >
                  <path
                    d="M18.9,16.776A10.539,10.539,0,1,0,16.776,18.9l5.1,5.1L24,21.88ZM10.5,18A7.5,7.5,0,1,1,18,10.5,7.507,7.507,0,0,1,10.5,18Z"
                  />
                </svg>
              </div>
              <span className="hidden sm:inline-block text-xs font-medium text-white/90">
                Search employee...
              </span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-white/20 text-white rounded border border-white/25 shadow-xs">
                Ctrl K
              </kbd>
            </button>

            {/* Leave Notification Bell for HR, Admin and HOD */}
            {isApprover && (
              <LeaveNotificationBell
                user={user}
                onOpenApprovals={() => navigateWithLoader(() => setMainView('leave_approvals'), 'Loading Leave Approvals')}
              />
            )}

            {/* Department Filter Dropdown */}
            {departments && departments.length > 1 && (
              <div className="relative flex items-center">
                <select
                  value={selectedDept}
                  onChange={e => setSelectedDept(e.target.value)}
                  title={`Department: ${formatDepartmentLabel(selectedDept)}`}
                  className="appearance-none bg-white dark:bg-[#161d2f] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 rounded-full pl-3 pr-7 py-1.5 text-xs font-medium outline-none cursor-pointer focus:border-[#304FFE]/50 transition-colors duration-200 ease-out max-w-[200px] truncate shadow-xs"
                >
                  {departments.map(dept => (
                    <option key={dept as any} value={dept as any} className="bg-white dark:bg-[#161d2f] text-slate-800 dark:text-slate-200">
                      {formatDepartmentLabel(dept)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2" />
              </div>
            )}

            {/* Day / Night Animated Theme Switch */}
            <div className="flex items-center">
              <DayNightSwitch checked={isDark} onChange={toggleTheme} id="admin-header-theme-switch" />
            </div>

            {/* User Profile Pill — click to open profile panel */}
            <button
              onClick={() => setIsProfileOpen(true)}
              className="flex items-center gap-2 pl-2 rounded-xl px-2 py-1 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors duration-150 group"
              title="Open Profile"
            >
              <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 group-hover:text-slate-900 dark:group-hover:text-white transition-colors duration-150">
                {user?.name || 'Mervin Ezekiel V'}
              </span>
              <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-[#161d2f] border border-slate-300 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 group-hover:border-[#304FFE]/50 dark:group-hover:border-[#304FFE]/40 transition-colors duration-150">
                <User className="w-4 h-4" />
              </div>
            </button>
          </div>
        </header>

        {/* ===== USER PROFILE MODAL (Admin, HR, HOD, Employee) ===== */}
        <UserProfileModal
          isOpen={isProfileOpen}
          onClose={() => setIsProfileOpen(false)}
          user={user}
          processed={processed}
          store={store}
          isDark={isDark}
          toggleTheme={toggleTheme}
          onSignOut={() => {
            setIsProfileOpen(false)
            setUser(null)
            setSelectedEmployee(null)
            setLoginForm({ email: '', password: '' })
            showToast("Logged out successfully", "success")
          }}
        />

        <main className="p-4 sm:p-6 space-y-5 sm:space-y-6 w-full flex-1 min-w-0 min-h-screen bg-[#e8edf5] dark:bg-[#0b0f19] transition-colors duration-200">
          {mainView === 'dashboard' && (
            <>
              {/* 4 Metric KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div
                  onClick={() => changeTabWithDirection('summary')}
                  className="kpi-card bg-white dark:bg-[#111726] rounded-2xl p-5 border border-slate-200/80 dark:border-white/10 shadow-sm dark:shadow-md cursor-pointer hover:border-[#304FFE]/40 transition-colors"
                >
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">TOTAL EMPLOYEES</div>
                  <div className="text-[28px] font-bold text-slate-900 dark:text-white mt-1">{processed?.summary?.length || 620}</div>
                </div>

                <div
                  onClick={() => changeTabWithDirection('leave_details')}
                  className="kpi-card bg-white dark:bg-[#111726] rounded-2xl p-5 border border-blue-500/40 dark:border-blue-500/50 shadow-sm dark:shadow-md cursor-pointer hover:border-[#304FFE]/40 transition-colors"
                >
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">LEAVE ANOMALIES</div>
                  <div className="text-[28px] font-bold text-slate-900 dark:text-white mt-1">{processed?.meta?.leave_anomalies_count ?? (processed?.leaveDetails?.length || 25)}</div>
                </div>

                <div
                  onClick={() => changeTabWithDirection('matrix')}
                  className="kpi-card bg-white dark:bg-[#111726] rounded-2xl p-5 border border-slate-200/80 dark:border-white/10 shadow-sm dark:shadow-md cursor-pointer hover:border-[#304FFE]/40 transition-colors"
                >
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">PRESENT / HEALTHY</div>
                  <div className="text-[28px] font-bold text-slate-900 dark:text-white mt-1">{processed?.meta?.present_healthy_count ?? ((processed?.summary || []).filter((e: any) => e.present_days > 0)?.length || 595)}</div>
                </div>

                <div
                  onClick={() => changeTabWithDirection('matrix')}
                  className="kpi-card bg-white dark:bg-[#111726] rounded-2xl p-5 border border-slate-200/80 dark:border-white/10 shadow-sm dark:shadow-md cursor-pointer hover:border-[#304FFE]/40 transition-colors"
                >
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">TOTAL WORKING HOURS</div>
                  <div className="text-[28px] font-bold text-slate-900 dark:text-white mt-1">{processed?.meta?.total_working_hours ? `${Number(processed.meta.total_working_hours).toLocaleString()}` : (processed?.stats?.grandTotalHours || "8402")}</div>
                </div>
              </div>
            </>
          )}

          {mainView === 'import_export' && (
            <CalculationsExportView
              user={user}
              showToast={showToast}
              onNavigateToMatrix={(month) => {
                if (month) store.setSelectedMonth(month)
                setMainView('dashboard')
                setActiveTab('matrix')
              }}
              manualProps={SecurityGates.canManageLeaves(user) ? {
                excelFile,
                removeExcelFile,
                handleSelectExcelFile,
                excelInputRef,
                handleExcelFile,
                leaveBalancesFile,
                removeLeaveBalancesFile,
                handleSelectLeaveBalancesFile,
                leaveBalancesInputRef,
                handleLeaveBalancesFile,
                onDropLeave,
                outputFileName,
                setOutputFileName,
                selectSaveLocation,
                outputFolder,
                openFolderNative,
                processNow,
                workbook,
                config,
                isProcessing,
                showPyPreview,
                setShowPyPreview,
                pythonFile,
                pythonContent
              } : undefined}
            />
          )}

          {/* Column Mapping Drawer / Modal */}
          <AnimatePresence>
            {showMappingPanel && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="bg-white dark:bg-slate-900 rounded-[24px] p-5 space-y-4 border border-slate-200 dark:border-white/5 shadow-lg text-slate-800 dark:text-slate-100 transition-colors duration-200">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/5 pb-3">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <h3 className="font-semibold text-[14px] text-slate-900 dark:text-slate-100">Excel Column Mapping Auto-Detection</h3>
                  </div>
                  <button onClick={() => setShowMappingPanel(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"><X className="w-4 h-4" /></button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {Object.entries({
                    emp_id: 'Employee ID',
                    emp_name: 'Employee Name',
                    date: 'Punch Date',
                    time: 'Punch Time',
                    datetime: 'Punch DateTime',
                    department: 'Department'
                  }).map(([key, label]) => (
                    <div key={key} className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                      <label className="text-[10px] text-slate-500 uppercase font-mono block mb-1 font-bold">{label}</label>
                      <select
                        value={customMappings[key] || ''}
                        onChange={(e: any) => {
                          const updated = { ...customMappings, [key]: e.target.value }
                          setCustomMappings(updated)
                          if (workbook) {
                            const res = processExcelInBrowser(workbook, config, updated)
                            setProcessed(res)
                          }
                        }}
                        className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-blue-500"
                      >
                        <option value="" className="bg-white text-slate-900">-- None / Auto --</option>
                        {availableCols.map(col => (
                          <option key={col} value={col} className="bg-white text-slate-900">{col}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Leave Approvals View for HOD / Admin / HR */}
          {mainView === 'leave_approvals' && (
            <LeaveApprovalsView
              user={user}
              onBackToDashboard={() => setMainView('dashboard')}
              showToast={showToast}
              onApproveCallback={handleLeaveApprovedCallback}
              onDeleteCallback={handleLeaveDeletedCallback}
            />
          )}

          {/* Main Attendance & Leave Balances Table Views */}
          {mainView === 'dashboard' && (
            <div className="w-full space-y-4">
              {/* Tab Navigation Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/10 pb-3">
                <div
                  ref={tabContainerRef}
                  className="relative inline-flex items-center gap-1 p-1 bg-slate-100/90 dark:bg-white/[0.04] rounded-2xl border border-slate-200/80 dark:border-white/10 backdrop-blur-md select-none overflow-hidden"
                >
                  {/* Physical piece of glass that smoothly slides across from side to side */}
                  <motion.div
                    initial={false}
                    animate={{
                      x: mainTabPillStyle.left,
                      width: mainTabPillStyle.width,
                      opacity: mainTabPillStyle.opacity
                    }}
                    transition={{
                      type: 'spring',
                      stiffness: 380,
                      damping: 30
                    }}
                    className={`absolute top-1 bottom-1 left-0 rounded-xl shadow-[0_4px_16px_rgba(37,99,235,0.38),inset_0_1px_1.5px_rgba(255,255,255,0.45),inset_0_-1px_1px_rgba(0,0,0,0.2)] border border-white/30 backdrop-blur-md pointer-events-none overflow-hidden z-0 transition-colors duration-300 ${activeTab === 'resigned'
                      ? 'bg-gradient-to-r from-rose-600 via-[#e11d48] to-rose-700 shadow-[0_4px_16px_rgba(225,29,72,0.38)]'
                      : 'bg-gradient-to-r from-blue-600 via-[#3157e8] to-indigo-600 shadow-[0_4px_16px_rgba(37,99,235,0.38)]'
                      }`}
                  >
                    {/* Glossy Top Glass Glare Reflection */}
                    <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent pointer-events-none rounded-t-xl" />
                  </motion.div>

                  {[
                    { id: 'matrix', label: 'Daily Matrix', icon: Calendar },
                    { id: 'summary', label: 'Leave Balances Table', icon: FileSpreadsheet },
                    { id: 'leave_details', label: 'Leave Details Log', icon: ClipboardList },
                    { id: 'resigned', label: 'Resigned Staff', icon: UserMinus, badge: resignedEmployeesCount },
                  ].map((tab) => {
                    const isActive = activeTab === tab.id;
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        ref={(el) => { tabBtnRefs.current[tab.id] = el; }}
                        onClick={() => {
                          handleDashboardTabChange(tab.id);
                        }}
                        className={`relative z-10 px-4 py-2 rounded-xl text-xs font-bold transition-colors duration-200 flex items-center gap-2 cursor-pointer select-none outline-none ${isActive
                          ? 'text-white'
                          : tab.id === 'resigned'
                            ? 'text-rose-500/90 dark:text-rose-400 hover:text-rose-600 dark:hover:text-rose-300'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                        {tab.badge !== undefined && tab.badge > 0 && (
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold border transition-colors duration-150 ${isActive
                              ? 'bg-white/25 border-white/40 text-white'
                              : 'bg-rose-500/15 border-rose-500/30 text-rose-500 dark:text-rose-300'
                              }`}
                          >
                            {tab.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {!processed ? (
                <div className="bg-white dark:bg-[#111726] rounded-2xl p-12 text-center space-y-3 border border-slate-200/80 dark:border-white/10 shadow-xl shadow-slate-900/5 dark:shadow-black/50">
                  <FileSpreadsheet className="w-10 h-10 text-slate-400 dark:text-slate-500 mx-auto" />
                  <p className="text-[13px] text-slate-600 dark:text-slate-400">No Attendance File Loaded Yet</p>
                  <div className="pt-2">
                    <LiquidMetalButton
                      onClick={() => loadSampleData(false)}
                      height={44}
                      className="min-w-[240px]"
                      icon={<Sparkles className="w-4 h-4 text-amber-400" />}
                    >
                      Load Demo Sample Dataset
                    </LiquidMetalButton>
                  </div>
                </div>
              ) : (
                <AnimatePresence mode="wait" custom={slideDirection}>
                  <motion.div
                    key={activeTab}
                    custom={slideDirection}
                    initial={(dir: number) => ({ opacity: 0, x: (dir || 1) * 35 })}
                    animate={{ opacity: 1, x: 0 }}
                    exit={(dir: number) => ({ opacity: 0, x: (dir || 1) * -35 })}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full overflow-hidden"
                  >
                    {activeTab === 'matrix' ? (
                      <LegacyMatrix data={filteredMatrix} onRowClick={handleSelectEmployee} />
                    ) : activeTab === 'summary' ? (
                      <LeaveSummaryTable
                        leaveSummary={processed?.summary || []}
                        searchTerm={searchQuery}
                        setSearchTerm={setSearchQuery}
                        selectedDepartment={selectedDept === 'ALL' ? '' : selectedDept}
                        setSelectedDepartment={(d: string) => setSelectedDept(d || 'ALL')}
                        departments={departments.filter(d => d !== 'ALL')}
                        exportToExcel={() => exportToExcel(processed, config, 'Leave_Balances.xlsx')}
                        onSelectEmployee={handleSelectEmployee}
                        userRole={user?.primaryRole || user?.role}
                      />
                    ) : activeTab === 'resigned' ? (
                      <ResignedEmployeesTable
                        employees={store.employees}
                        attendanceLogs={store.attendanceLogs}
                        onSelectEmployee={handleSelectEmployee}
                      />
                    ) : (
                      <LeaveDetailsTable
                        leaveDetails={filteredLeaveDetails || []}
                        summaryList={processed?.summary || []}
                        onSelectEmployee={handleSelectEmployee}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              )}
            </div>
          )}

          {/* --- HR CONFIG & RULES MODAL --- */}
          <AnimatePresence>
            {showSettings && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
              >
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="bg-white dark:bg-[#111726] rounded-[28px] max-w-[650px] w-full border border-slate-200/80 dark:border-white/10 shadow-2xl p-6 space-y-5 text-slate-800 dark:text-slate-100 gpu-layer transition-colors duration-200"
                >
                  <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-200 dark:border-amber-800/50">
                        <Settings2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-[15px] text-slate-900 dark:text-slate-100">HR Attendance Processing Rules</h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Configure hours, late limits, weekoffs & holidays</p>
                      </div>
                    </div>
                    <button onClick={() => setShowSettings(false)} className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"><X className="w-4 h-4" /></button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[12px]">
                    {/* Company Name */}
                    <div className="bg-slate-50 dark:bg-[#161d2f] rounded-xl p-3 space-y-1 border border-slate-200/80 dark:border-white/10">
                      <label className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-mono font-bold">Company Name</label>
                      <input
                        value={config.company_name}
                        onChange={e => setConfig((prev: any) => ({ ...prev, company_name: e.target.value }))}
                        className="w-full bg-white dark:bg-[#1a2337] border border-slate-300 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white outline-none focus:border-[#304FFE]"
                      />
                    </div>

                    {/* Target Month */}
                    <div className="bg-slate-50 dark:bg-[#161d2f] rounded-xl p-3 space-y-1 border border-slate-200/80 dark:border-white/10">
                      <label className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-mono font-bold">Target Month</label>
                      <input
                        type="month"
                        value={config.month}
                        onChange={e => {
                          const newM = e.target.value
                          setConfig((prev: any) => ({ ...prev, month: newM }))
                          if (workbook) {
                            const res = processExcelInBrowser(workbook, { ...config, month: newM }, customMappings)
                            setProcessed(res)
                          }
                        }}
                        className="w-full bg-white dark:bg-[#1a2337] border border-slate-300 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white outline-none font-mono focus:border-[#304FFE]"
                      />
                    </div>

                    {/* Full Day Hours */}
                    <div className="bg-slate-50 dark:bg-[#161d2f] rounded-xl p-3 space-y-1 border border-slate-200/80 dark:border-white/10">
                      <label className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-mono font-bold">Full Day Working Hours</label>
                      <input
                        type="number" step="0.5"
                        value={config.full_day_hours as any}
                        onChange={e => setConfig((prev: any) => ({ ...prev, full_day_hours: Number(e.target.value) }))}
                        className="w-full bg-white dark:bg-[#1a2337] border border-slate-300 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white outline-none font-mono focus:border-[#304FFE]"
                      />
                    </div>

                    {/* Half Day Threshold */}
                    <div className="bg-slate-50 dark:bg-[#161d2f] rounded-xl p-3 space-y-1 border border-slate-200/80 dark:border-white/10">
                      <label className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-mono font-bold">Half Day Hours Threshold</label>
                      <input
                        type="number" step="0.5"
                        value={config.working_hours as any}
                        onChange={e => setConfig((prev: any) => ({ ...prev, working_hours: Number(e.target.value) }))}
                        className="w-full bg-white dark:bg-[#1a2337] border border-slate-300 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white outline-none font-mono focus:border-[#304FFE]"
                      />
                    </div>

                    {/* Late Punch Threshold */}
                    <div className="bg-slate-50 dark:bg-[#161d2f] rounded-xl p-3 space-y-1 border border-slate-200/80 dark:border-white/10">
                      <label className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-mono font-bold">Late Punch Cutoff Time</label>
                      <input
                        type="time"
                        value={config.late_threshold}
                        onChange={e => setConfig((prev: any) => ({ ...prev, late_threshold: e.target.value }))}
                        className="w-full bg-white dark:bg-[#1a2337] border border-slate-300 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white outline-none font-mono focus:border-[#304FFE]"
                      />
                    </div>

                    {/* Weekoff Selector */}
                    <div className="bg-slate-50 dark:bg-[#161d2f] rounded-xl p-3 space-y-1 border border-slate-200/80 dark:border-white/10">
                      <label className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-mono font-bold">Company Week Offs</label>
                      <div className="flex gap-2 pt-1">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((dName, dayIdx) => {
                          const isWO = (config.weekoff || []).includes(dayIdx)
                          return (
                            <button
                              key={dName}
                              onClick={() => {
                                const newWO = isWO ? config.weekoff.filter(w => w !== dayIdx) : [...(config.weekoff || []), dayIdx]
                                setConfig((prev: any) => ({ ...prev, weekoff: newWO }))
                              }}
                              className={`px-2 py-1 rounded text-[10px] font-bold border transition-colors ${isWO ? 'bg-[#304FFE] text-white border-[#304FFE]' : 'bg-white dark:bg-[#1a2337] text-slate-600 dark:text-slate-300 border-slate-300 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5'
                                }`}
                            >
                              {dName}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Holidays Manager */}
                  <div className="bg-slate-50 dark:bg-[#161d2f] rounded-xl p-3 space-y-2 border border-slate-200/80 dark:border-white/10">
                    <label className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-mono font-bold">Custom Company Holidays</label>
                    <div className="flex gap-2">
                      <input
                        type="date"
                        value={config.newHoliday || ''}
                        onChange={e => setConfig((prev: any) => ({ ...prev, newHoliday: e.target.value }))}
                        className="bg-white dark:bg-[#1a2337] border border-slate-300 dark:border-white/10 rounded-lg px-2.5 py-1 text-[11px] text-slate-900 dark:text-white outline-none font-mono focus:border-[#304FFE]"
                      />
                      <button
                        onClick={() => {
                          if (!config.newHoliday) return
                          const updatedHols = [...(config.holidays || []), config.newHoliday]
                          setConfig((prev: any) => ({ ...prev, holidays: updatedHols, newHoliday: '' }))
                          showToast(`Added holiday: ${config.newHoliday}`)
                        }}
                        className="px-3.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#304FFE] hover:bg-[#3b5bfd] text-white shadow-sm cursor-pointer"
                      >
                        + Add Holiday
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(config.holidays || []).map((hol, idx) => (
                        <span key={idx} className="bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full text-[10px] text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800/50 flex items-center gap-1 font-semibold">
                          {hol}
                          <button onClick={() => setConfig((prev: any) => ({ ...prev, holidays: prev.holidays.filter((_: any, i: any) => i !== idx) }))} className="hover:text-rose-600">
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Save & Apply */}
                  <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200/80 dark:border-white/10">
                    <button onClick={() => setShowSettings(false)} className="px-4 py-2 rounded-xl text-[12px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer">Cancel</button>
                    <LiquidMetalButton
                      onClick={() => {
                        if (workbook) {
                          const res = processExcelInBrowser(workbook, config, customMappings)
                          setProcessed(res)
                          showToast("✅ Config applied and attendance re-evaluated!")
                        }
                        setShowSettings(false)
                      }}
                      height={40}
                      className="min-w-[210px]"
                      icon={<Check className="w-3.5 h-3.5 text-emerald-400" />}
                    >
                      Apply Config & Re-calculate
                    </LiquidMetalButton>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Footer inside main content column */}
        <footer className="px-6 py-4 text-center border-t border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-[#111726]/85 backdrop-blur-xl text-[11px] text-slate-500 dark:text-slate-400 transition-colors duration-200">
          <span>Autocrat Engineers</span> • <span>Leave Tracker v1.1</span>
        </footer>

        {/* --- GLOBAL SEARCH COMMAND PALETTE (CTRL + K) --- */}
        <AnimatePresence>
          {isGlobalSearchOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setIsGlobalSearchOpen(false)}
              className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex flex-col items-center pt-[10vh] px-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: -10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -10 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                onClick={e => e.stopPropagation()}
                className="w-full max-w-2xl flex flex-col items-center"
              >
                {/* Global Search Bar (Royal Sapphire Pill with Ctrl+K) */}
                <div className="w-full px-5 py-3.5 overflow-hidden h-[68px] bg-gradient-to-r from-[#304FFE] to-[#3b5bfd] shadow-[0_10px_35px_rgba(48,79,254,0.45)] rounded-full flex items-center border border-white/20">
                  <div className="flex items-center justify-center fill-white shrink-0 pl-1">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      id="Isolation_Mode"
                      data-name="Isolation Mode"
                      viewBox="0 0 24 24"
                      width="24"
                      height="24"
                      className="fill-white"
                    >
                      <path
                        d="M18.9,16.776A10.539,10.539,0,1,0,16.776,18.9l5.1,5.1L24,21.88ZM10.5,18A7.5,7.5,0,1,1,18,10.5,7.507,7.507,0,0,1,10.5,18Z"
                      />
                    </svg>
                  </div>
                  <input
                    ref={globalSearchInputRef}
                    type="text"
                    value={globalSearchQuery}
                    onChange={e => {
                      setGlobalSearchQuery(e.target.value)
                      setSelectedSearchIndex(0)
                    }}
                    onKeyDown={handleGlobalSearchKeyDown}
                    placeholder="Type employee name (e.g. Mervin) and press Enter..."
                    className="outline-none text-[18px] sm:text-[20px] bg-transparent w-full text-white placeholder:text-white/60 font-normal px-4"
                  />
                  {globalSearchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setGlobalSearchQuery('')
                        globalSearchInputRef.current?.focus()
                      }}
                      className="text-white/70 hover:text-white p-1 mr-1"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <div className="flex items-center gap-1 shrink-0 pr-1">
                    <kbd className="px-2.5 py-1 text-[11px] font-mono font-bold bg-white/20 text-white rounded-lg border border-white/25 shadow-xs">
                      ESC
                    </kbd>
                  </div>
                </div>

                {/* Real-time Employee Results Dropdown */}
                <div className="w-full mt-3 bg-white dark:bg-[#111726] rounded-3xl shadow-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden">
                  {/* Results Header */}
                  <div className="px-5 py-2.5 bg-slate-50/80 dark:bg-white/[0.03] border-b border-slate-100 dark:border-white/5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    <span>
                      {matchedEmployees.length === 0
                        ? 'No matches'
                        : `${matchedEmployees.length} employee${matchedEmployees.length > 1 ? 's' : ''} found`}
                    </span>
                    <span className="flex items-center gap-2 font-mono">
                      <span>↑↓ Navigate</span>
                      <span>•</span>
                      <span>↵ Enter to view details</span>
                    </span>
                  </div>

                  {/* List of matched employees */}
                  <div className="max-h-[360px] overflow-y-auto p-2 space-y-1">
                    {matchedEmployees.length === 0 ? (
                      <div className="py-12 text-center text-slate-400 dark:text-slate-500">
                        <Users className="w-10 h-10 mx-auto mb-2 opacity-40 text-[#304FFE]" />
                        <p className="text-sm font-medium">No employee found matching "{globalSearchQuery}"</p>
                        <p className="text-xs text-slate-400 mt-1">Try searching by name, ID or department</p>
                      </div>
                    ) : (
                      matchedEmployees.map((emp: any, idx: number) => {
                        const isSelected = idx === selectedSearchIndex
                        const empName = emp.emp_name || emp.name || 'Unknown'
                        const empId = emp.emp_id || emp.id || ''
                        const dept = emp.department || 'General'
                        const initials = empName.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()

                        return (
                          <div
                            key={`${empId}-${idx}`}
                            onClick={() => openEmployeeFromSearch(emp)}
                            onMouseEnter={() => setSelectedSearchIndex(idx)}
                            className={`group flex items-center justify-between px-4 py-3 rounded-2xl cursor-pointer transition-all duration-150 ${isSelected
                              ? 'bg-[#304FFE] text-white shadow-md'
                              : 'hover:bg-slate-100 dark:hover:bg-white/5 text-slate-800 dark:text-slate-200'
                              }`}
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div
                                className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${isSelected
                                  ? 'bg-white text-[#304FFE] shadow-sm'
                                  : 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300'
                                  }`}
                              >
                                {initials}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="font-semibold text-[14px] truncate">{empName}</p>
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium ${isSelected
                                      ? 'bg-white/20 text-white border border-white/30'
                                      : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-400 border border-slate-200/60 dark:border-white/10'
                                      }`}
                                  >
                                    #{empId}
                                  </span>
                                </div>
                                <p
                                  className={`text-[11px] truncate flex items-center gap-1.5 mt-0.5 ${isSelected ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'
                                    }`}
                                >
                                  <Briefcase className="w-3 h-3 shrink-0" />
                                  <span>{dept} Department</span>
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 ml-3">
                              <span
                                className={`text-[11px] font-medium flex items-center gap-1 px-2.5 py-1 rounded-lg transition-opacity ${isSelected
                                  ? 'opacity-100 bg-white/20 text-white border border-white/30'
                                  : 'opacity-0 group-hover:opacity-100 text-slate-400'
                                  }`}
                              >
                                <span>Open view</span>
                                <span className="font-mono">↵</span>
                              </span>
                            </div>
                          </div>
                        )
                      })
                    )}
                  </div>

                  {/* Footer hint */}
                  <div className="px-5 py-2.5 bg-slate-50 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                    <div className="flex items-center gap-3">
                      <span>Example: Type <strong className="text-[#3b5bfd] font-semibold">Mervin</strong> &amp; press Enter</span>
                    </div>
                    <span className="font-mono">Ctrl + K anywhere</span>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* --- DETAILED EMPLOYEE ATTENDANCE & LEAVE MODAL --- */}
        <AnimatePresence>
          {selectedEmployee && empDetails && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
            >
              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.98 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="bg-white dark:bg-[#111726] rounded-[28px] w-[1040px] max-w-[96vw] h-[88vh] min-h-[660px] max-h-[850px] flex flex-col border border-slate-200/80 dark:border-white/10 shadow-2xl shadow-slate-900/15 dark:shadow-black/80 p-5 sm:p-6 text-slate-800 dark:text-slate-100 gpu-layer transition-colors duration-200 overflow-hidden"
              >

                {/* Modal Header */}
                <div className="flex items-start justify-between border-b border-slate-200 dark:border-white/10 pb-3 flex-shrink-0">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-slate-800 dark:text-slate-200 shadow-sm flex items-center justify-center font-bold text-lg sm:text-xl flex-shrink-0">
                      {selectedEmployee.emp_name.split(' ').map((n: any) => n[0]).join('').slice(0, 2)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">{selectedEmployee.emp_name}</h2>
                        <span className="font-mono text-[11px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 px-2 py-0.5 rounded-lg text-slate-700 dark:text-slate-300 font-semibold">{selectedEmployee.emp_id}</span>
                      </div>
                      <div className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                        <span className="flex items-center gap-1.5"><Briefcase className="w-3.5 h-3.5 text-slate-400" /> {resolveDepartmentName(selectedEmployee.department)}</span>
                        <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600"></span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{empDetails.summaryRow['Attendance %'] || 100}% Monthly Attendance</span>
                        <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600"></span>
                        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {selectedEmployee.status || 'Working'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 sm:gap-4 flex-shrink-0">
                    {store.isLoaded && <MonthNavigator />}
                    <button
                      onClick={() => setSelectedEmployee(null)}
                      title="Close"
                      className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* STICKY PERSISTENT KPI SUMMARY BAR */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 my-3 flex-shrink-0">
                  <div className="bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-2xl p-2.5 text-center shadow-xs">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold block">Present</span>
                    <div className="flex items-baseline justify-center gap-1 my-0.5">
                      <span className="text-xl font-extrabold text-slate-900 dark:text-white">{empDetails.presentCount}</span>
                      <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Days</span>
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-mono">
                      {empDetails.presentCount + (empDetails.halfDayCount * 0.5)} eff. present
                    </span>
                  </div>

                  <div className="bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-2xl p-2.5 text-center shadow-xs">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold block">Half Days</span>
                    <div className="flex items-baseline justify-center gap-1 my-0.5">
                      <span className="text-xl font-extrabold text-slate-900 dark:text-white">{empDetails.halfDayCount}</span>
                      <span className="text-[11px] text-amber-500 dark:text-amber-400 font-medium">Days</span>
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-mono">
                      ½P / 0.5 absence
                    </span>
                  </div>

                  <div className="bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-2xl p-2.5 text-center shadow-xs">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold block">Total Absences</span>
                    <div className="flex items-baseline justify-center gap-1 my-0.5">
                      <span className="text-xl font-extrabold text-slate-900 dark:text-white">{empDetails.unassignedAbsenceTotal}</span>
                      <span className="text-[11px] text-rose-500 dark:text-rose-400 font-medium">Days</span>
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-mono">
                      {empDetails.absentCount} full + {empDetails.halfDayCount * 0.5} HD
                    </span>
                  </div>

                  <div className="bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-2xl p-2.5 text-center shadow-xs">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold block">Offs & Hol</span>
                    <div className="flex items-baseline justify-center gap-1 my-0.5">
                      <span className="text-xl font-extrabold text-slate-900 dark:text-white">{empDetails.offsAndHolCount}</span>
                      <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">Days</span>
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-mono">
                      {empDetails.woCount} WO • {empDetails.holCount} Hol
                    </span>
                  </div>

                  <div className="bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-2xl p-2.5 text-center col-span-2 sm:col-span-1 shadow-xs">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold block">Biometric Hours</span>
                    <div className="flex items-baseline justify-center gap-1 my-0.5">
                      <span className="text-xl font-extrabold text-slate-900 dark:text-white">{empDetails.totalHours}</span>
                      <span className="text-[11px] text-[#304FFE] dark:text-[#536dfe] font-medium">Hours</span>
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-mono">
                      Total Punch Time
                    </span>
                  </div>
                </div>

                {/* Section Tabs Switcher */}
                <div className="flex items-center gap-1.5 sm:gap-2 p-1.5 bg-slate-100 dark:bg-[#161d2f] rounded-2xl border border-slate-200/80 dark:border-white/10 mb-3 flex-shrink-0">
                  <button
                    onClick={() => setEmployeeDetailTab('attendance')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer ${employeeDetailTab === 'attendance'
                      ? 'bg-white dark:bg-[#111726] text-slate-900 dark:text-white shadow-sm border border-slate-200/80 dark:border-white/10 scale-[1.01]'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/5'
                      }`}
                  >
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span>Daily Attendance Log</span>
                  </button>

                  <button
                    onClick={() => setEmployeeDetailTab('leaves')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer ${employeeDetailTab === 'leaves'
                      ? 'bg-white dark:bg-[#111726] text-slate-900 dark:text-white shadow-sm border border-slate-200/80 dark:border-white/10 scale-[1.01]'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/5'
                      }`}
                  >
                    <ClipboardList className="w-4 h-4 text-slate-400" />
                    <span>Leave Records & Balances</span>
                    {empDetails.empLeaveRecords.length > 0 && (
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${employeeDetailTab === 'leaves' ? 'bg-[#304FFE]/15 text-[#304FFE] dark:text-[#536dfe]' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                        }`}>
                        {empDetails.empLeaveRecords.length}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => setEmployeeDetailTab('biometric')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer ${employeeDetailTab === 'biometric'
                      ? 'bg-white dark:bg-[#111726] text-slate-900 dark:text-white shadow-sm border border-slate-200/80 dark:border-white/10 scale-[1.01]'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/5'
                      }`}
                  >
                    <Clock className="w-4 h-4 text-slate-400" />
                    <span>Biometric Records</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${employeeDetailTab === 'biometric' ? 'bg-[#304FFE]/15 text-[#304FFE] dark:text-[#536dfe]' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                      }`}>
                      {(empDetails.empDaily || []).filter((d: any) => (d.first_punch && d.first_punch !== '00:00:00') || (d.in_time && d.in_time !== '00:00:00')).length}
                    </span>
                  </button>
                </div>

                {/* SCROLLABLE TAB CONTENT BODY - With min-h-0 and flex-1, outer modal NEVER changes size */}
                <div
                  className="overflow-y-auto flex-1 min-h-0 pr-1 space-y-4"
                  onScroll={() => setCalendarHoverCard(null)}
                >
                  {/* TAB 1: DAILY ATTENDANCE LOG */}
                  {employeeDetailTab === 'attendance' && (
                    <div className="space-y-4 animate-fadeIn">
                      {/* Monthly Attendance Calendar Grid */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold text-[13px] flex items-center gap-2 text-slate-900 dark:text-slate-100">
                            <Calendar className="w-4 h-4 text-slate-400" /> Daily Calendar Grid
                          </h3>
                          <span className="text-[11px] text-slate-400 font-mono">Month: {store.selectedMonth || 'Current'}</span>
                        </div>

                        {/* Day of Week Headers - Monday to Sunday */}
                        <div className="grid grid-cols-7 gap-2 text-center text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          <div>Mon</div>
                          <div>Tue</div>
                          <div>Wed</div>
                          <div>Thu</div>
                          <div>Fri</div>
                          <div className="text-slate-600 dark:text-slate-400 font-bold">Sat</div>
                          <div className="text-slate-600 dark:text-slate-400 font-bold">Sun</div>
                        </div>

                        <div className="grid grid-cols-7 gap-2 text-center text-[11px]">
                          {/* Padding Days for Monday-start week format */}
                          {(() => {
                            if (!processed.allDates || processed.allDates.length === 0) return null
                            const firstDateStr = processed.allDates[0]
                            const firstDObj = new Date(firstDateStr + 'T00:00:00')
                            const paddingDays = (firstDObj.getDay() + 6) % 7
                            return Array.from({ length: paddingDays }).map((_: any, i: any) => (
                              <div key={`pad-${i}`} className="bg-slate-50/20 dark:bg-white/[0.02] border border-dashed border-slate-200 dark:border-white/5 rounded-xl h-14"></div>
                            ))
                          })()}

                          {processed.allDates.map((d: any, dateIdx: number) => {
                            const firstDateStr = processed.allDates[0]
                            const firstDObj = new Date(firstDateStr + 'T00:00:00')
                            const paddingDays = (firstDObj.getDay() + 6) % 7
                            const gridCol = (paddingDays + dateIdx) % 7
                            const gridRow = Math.floor((paddingDays + dateIdx) / 7)

                            const selMatrixRow = (processed?.matrix || []).find((m: any) => String(m.emp_id) === String(selectedEmployee?.emp_id)) || {};
                            const rawStatus = (selectedEmployee && selectedEmployee[d] !== undefined)
                              ? selectedEmployee[d]
                              : (selMatrixRow[d] || '-')
                            const dayLog = processed.daily ? processed.daily.find((r: any) => String(r.emp_id) === String(selectedEmployee.emp_id) && r.date === d) : null
                            const isSep17or18 = d.endsWith('-09-17') || d.endsWith('-09-18');
                            const hasRealData = dayLog && (
                              (dayLog.first_punch && dayLog.first_punch !== '00:00:00') ||
                              (dayLog.in_time && dayLog.in_time !== '00:00:00') ||
                              (dayLog.duration && dayLog.duration !== '00:00' && dayLog.duration !== '0' && dayLog.duration !== 0) ||
                              (dayLog.status && !['absent', 'a', 'ald', '-', 'unrecorded'].includes(String(dayLog.status).toLowerCase()))
                            );

                            const empObj = (processed?.employees || store.employees || []).find((e: any) => String(e.emp_id) === String(selectedEmployee.emp_id));
                            const empDoj = selectedEmployee.doj || empObj?.doj || selMatrixRow.doj || null;

                            const semanticStatus = (isSep17or18 && !hasRealData)
                              ? '-'
                              : (rawStatus === '-' || rawStatus === 'UNRECORDED')
                                ? '-'
                                : (['P', '3/4P', '1/2P', 'HD', 'WO', 'H', 'PL', 'CL', 'SL'].includes(rawStatus)
                                  ? rawStatus
                                  : (rawStatus === 'A' && isSep17or18 ? '-' : resolveAttendanceStatus(rawStatus, d, empDoj, dayLog?.duration, processed?.lastRecordedDateStr)))

                            const dayNum = parseInt(d.split('-')[2], 10)
                            const color = semanticStatus === 'P'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-500/30'
                              : semanticStatus === '3/4P'
                                ? 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/40 dark:text-orange-400 dark:border-orange-500/40 font-semibold'
                                : semanticStatus === '1/2P' || semanticStatus === 'HD'
                                  ? 'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-300 dark:border-yellow-500/40'
                                  : semanticStatus === 'A'
                                    ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/30 dark:text-rose-300 dark:border-rose-500/30'
                                    : semanticStatus === 'PL'
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-500/30 font-semibold'
                                      : semanticStatus === 'CL'
                                        ? 'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/30 dark:text-purple-300 dark:border-purple-500/30 font-semibold'
                                        : semanticStatus === 'SL'
                                          ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-500/30 font-semibold'
                                          : semanticStatus === 'H'
                                            ? 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-500/30'
                                            : semanticStatus === 'WO'
                                              ? 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-900/40 dark:text-slate-400 dark:border-white/5 opacity-80'
                                              : 'bg-slate-50/70 text-slate-400 border-slate-200/70 dark:bg-slate-900/20 dark:text-slate-600 dark:border-white/5'

                            const displayStatus = semanticStatus === '1/2P' ? '½P'
                              : semanticStatus === '3/4P' ? '¾P'
                                : semanticStatus === 'H' ? 'H'
                                  : semanticStatus === '-' ? '-'
                                    : semanticStatus || rawStatus;

                            const firstPunch = dayLog?.first_punch && dayLog.first_punch !== '00:00:00' ? dayLog.first_punch : (dayLog?.in_time && dayLog.in_time !== '00:00:00' ? dayLog.in_time : null)

                            const rawPunchRecords = String(dayLog?.punch_records || '')
                            const hasOutInRecords = rawPunchRecords.toLowerCase().includes('(out)') || (dayLog?.all_punches && dayLog.all_punches.length >= 2)
                            const distinctOutTime = dayLog?.out_time && dayLog.out_time !== '00:00:00' && dayLog.out_time !== dayLog.in_time ? dayLog.out_time : null
                            const validLastPunch = dayLog?.last_punch && dayLog.last_punch !== '00:00:00' && dayLog.last_punch !== firstPunch ? dayLog.last_punch : null

                            const lastPunch = hasOutInRecords
                              ? (validLastPunch || distinctOutTime || (dayLog?.all_punches && dayLog.all_punches.length > 1 ? dayLog.all_punches[dayLog.all_punches.length - 1] : null))
                              : (distinctOutTime || validLastPunch)

                            const hasInPunch = Boolean(firstPunch)
                            const hasOutPunch = Boolean(lastPunch && lastPunch !== firstPunch)

                            // Parse all punches for the hover card
                            const punchMatches = [...rawPunchRecords.matchAll(/(\d{1,2}:\d{2}(?::\d{2})?)\s*(?:\(([a-zA-Z]+)\))?/g)];
                            const dayPunchesList = (dayLog?.punch_details && dayLog.punch_details.length > 0)
                              ? dayLog.punch_details
                              : (punchMatches.length > 0
                                ? punchMatches.map((m, mIdx) => ({
                                  time: m[1],
                                  type: (m[2] ? m[2].toLowerCase() : (mIdx % 2 === 1 ? 'out' : 'in')) as 'in' | 'out'
                                }))
                                : (hasInPunch ? [{ time: firstPunch, type: 'in' }, ...(hasOutPunch ? [{ time: lastPunch, type: 'out' }] : [])] : []));

                            // Format duration for hover card
                            let durationDisplay = '-';
                            if (dayLog?.duration && String(dayLog.duration).trim()) {
                              const durStr = String(dayLog.duration).trim();
                              if (durStr.includes(':')) {
                                const [h, m] = durStr.split(':').map(Number);
                                durationDisplay = `${h}h ${m}m`;
                              } else {
                                durationDisplay = `${durStr} hrs`;
                              }
                            } else if (dayLog?.work_hours && dayLog.work_hours > 0) {
                              const hrs = Math.floor(dayLog.work_hours);
                              const mins = Math.round((dayLog.work_hours - hrs) * 60);
                              durationDisplay = `${hrs}h ${mins}m`;
                            } else if (hasInPunch && hasOutPunch) {
                              try {
                                const [inH, inM] = firstPunch.split(':').map(Number);
                                const [outH, outM] = lastPunch.split(':').map(Number);
                                const diff = (outH * 60 + (outM || 0)) - (inH * 60 + (inM || 0));
                                if (diff > 0) {
                                  durationDisplay = `${Math.floor(diff / 60)}h ${diff % 60}m`;
                                }
                              } catch (e) {
                                durationDisplay = '-';
                              }
                            }

                            const formattedFullDate = new Date(d + 'T00:00:00').toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric'
                            });

                            return (
                              <div
                                key={d}
                                onClick={() => {
                                  if (hasInPunch) {
                                    setCalendarHoverCard(null);
                                    setEmployeeDetailTab('biometric');
                                  }
                                }}
                                onMouseEnter={(e) => {
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const placement = rect.top < 230 ? 'bottom' : 'top';
                                  const targetX = rect.left + rect.width / 2;
                                  const targetY = placement === 'top' ? rect.top - 8 : rect.bottom + 8;

                                  setCalendarHoverCard({
                                    x: targetX,
                                    y: targetY,
                                    placement,
                                    data: {
                                      date: d,
                                      formattedDate: formattedFullDate,
                                      displayStatus: displayStatus === '1/2P' ? '½P' : (displayStatus === '3/4P' ? '¾P' : displayStatus),
                                      firstPunch,
                                      lastPunch,
                                      hasInPunch,
                                      hasOutPunch,
                                      duration: durationDisplay,
                                      punches: dayPunchesList
                                    }
                                  });
                                }}
                                onMouseLeave={() => {
                                  setCalendarHoverCard(null);
                                }}
                                className={`group relative rounded-xl p-1.5 border flex flex-col items-center justify-between min-h-[60px] shadow-xs ${color} hover:ring-2 hover:ring-slate-400/50 dark:hover:ring-white/30 transition-all ${hasInPunch ? 'cursor-pointer hover:scale-[1.02] active:scale-[0.98]' : 'cursor-default'}`}
                              >
                                <span className="text-[10px] font-mono opacity-70 leading-none">{dayNum}</span>
                                <span className="font-bold text-[11px] leading-tight flex-1 flex items-center justify-center text-center">{displayStatus === '1/2P' ? '½P' : (displayStatus === '3/4P' ? '¾P' : (displayStatus === 'H' ? 'H' : displayStatus))}</span>
                                {hasInPunch ? (
                                  hasOutPunch ? (
                                    <span className="text-[8px] font-mono opacity-80 leading-none truncate max-w-full tracking-tighter">
                                      {firstPunch.substring(0, 5)} - {lastPunch.substring(0, 5)}
                                    </span>
                                  ) : (
                                    <span className="text-[7.5px] font-mono text-amber-600/90 dark:text-amber-400/90 font-semibold leading-none truncate max-w-full tracking-tight">
                                      {firstPunch.substring(0, 5)} - No Out
                                    </span>
                                  )
                                ) : (
                                  <span className="text-[8px] font-mono opacity-40 leading-none">-</span>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: LEAVE RECORDS & BALANCES */}
                  {employeeDetailTab === 'leaves' && (
                    <div className="space-y-5 animate-fadeIn">
                      {/* PRIORITY DEDUCTION BANNER */}
                      <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl p-3.5 border border-slate-200 dark:border-white/5 flex items-center justify-between gap-3 text-slate-800 dark:text-slate-200">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-slate-800 dark:bg-slate-700 text-slate-300 border border-white/10 flex items-center justify-center flex-shrink-0">
                            <Layers3 className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-[12px] text-slate-900 dark:text-slate-100">HR Leave Deduction Priority Rule Active</h4>
                            <p className="text-[11px] text-slate-600 dark:text-slate-400">
                              Absences ({empDetails.deduction.unassignedAbsenceTotal} days) auto-deducted in sequence: <strong className="text-emerald-600 dark:text-emerald-400 font-semibold">PL ({empDetails.plUsed} used)</strong> → <strong className="text-purple-600 dark:text-purple-400 font-semibold">CL ({empDetails.clUsed} used)</strong> → <strong className="text-amber-600 dark:text-amber-400 font-semibold">SL ({empDetails.slUsed} used)</strong>
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono bg-white dark:bg-slate-700/60 px-3 py-1 rounded-full text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 whitespace-nowrap font-bold shadow-xs">
                          {empDetails.deduction.unassignedAbsenceTotal} Days Deducted
                        </span>
                      </div>

                      {/* Leave Balances Grid (PL, CL, SL) */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold text-[13px] flex items-center gap-2 text-slate-900 dark:text-slate-100">
                            <Award className="w-4 h-4 text-slate-400" /> HR Leave Balances & Remaining Allowance
                          </h3>
                          <span className="text-[11px] text-slate-400 font-mono">Priority: PL → CL → SL</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                          {/* PL (Privilege Leave) */}
                          <div className="bg-slate-50 dark:bg-slate-800/40 rounded-[20px] p-4 space-y-2 relative overflow-hidden border border-slate-200 dark:border-white/5">
                            <div className="flex items-center justify-between">
                              <span className="text-[12px] font-semibold text-slate-700 dark:text-slate-300 tracking-wider font-mono">PL • PRIVILEGE LEAVE</span>
                              <span className="text-[10px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 px-2 py-0.5 rounded-full font-mono font-bold">{empDetails.plRemaining} LEFT</span>
                            </div>
                            <div className="flex items-baseline gap-2">
                              <span className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">{empDetails.plRemaining}</span>
                              <span className="text-[12px] text-slate-500 dark:text-slate-400">/ {empDetails.plTotal} Days</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700/70 overflow-hidden">
                              <div style={{ width: `${(empDetails.plRemaining / empDetails.plTotal) * 100}%` }} className="h-full bg-emerald-500/80 rounded-full transition-all"></div>
                            </div>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">Total Used: <strong className="text-slate-700 dark:text-slate-300 font-medium">{empDetails.plUsed} days</strong> (Remaining: {empDetails.plRemaining})</p>
                          </div>

                          {/* CL (Casual Leave) */}
                          <div className="bg-slate-50 dark:bg-slate-800/40 rounded-[20px] p-4 space-y-2 relative overflow-hidden border border-slate-200 dark:border-white/5">
                            <div className="flex items-center justify-between">
                              <span className="text-[12px] font-semibold text-slate-700 dark:text-slate-300 tracking-wider font-mono">CL • CASUAL LEAVE</span>
                              <span className="text-[10px] bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20 px-2 py-0.5 rounded-full font-mono font-bold">{empDetails.clRemaining} LEFT</span>
                            </div>
                            <div className="flex items-baseline gap-2">
                              <span className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">{empDetails.clRemaining}</span>
                              <span className="text-[12px] text-slate-500 dark:text-slate-400">/ {empDetails.clTotal} Days</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700/70 overflow-hidden">
                              <div style={{ width: `${(empDetails.clRemaining / empDetails.clTotal) * 100}%` }} className="h-full bg-purple-500/80 rounded-full transition-all"></div>
                            </div>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">Total Used: <strong className="text-slate-700 dark:text-slate-300 font-medium">{empDetails.clUsed} days</strong> (Remaining: {empDetails.clRemaining})</p>
                          </div>

                          {/* SL (Sick Leave) */}
                          <div className="bg-slate-50 dark:bg-slate-800/40 rounded-[20px] p-4 space-y-2 relative overflow-hidden border border-slate-200 dark:border-white/5">
                            <div className="flex items-center justify-between">
                              <span className="text-[12px] font-semibold text-slate-700 dark:text-slate-300 tracking-wider font-mono">SL • SICK LEAVE</span>
                              <span className="text-[10px] bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 px-2 py-0.5 rounded-full font-mono font-bold">{empDetails.slRemaining} LEFT</span>
                            </div>
                            <div className="flex items-baseline gap-2">
                              <span className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">{empDetails.slRemaining}</span>
                              <span className="text-[12px] text-slate-500 dark:text-slate-400">/ {empDetails.slTotal} Days</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700/70 overflow-hidden">
                              <div style={{ width: `${(empDetails.slRemaining / empDetails.slTotal) * 100}%` }} className="h-full bg-amber-500/80 rounded-full transition-all"></div>
                            </div>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">Total Used: <strong className="text-slate-700 dark:text-slate-300 font-medium">{empDetails.slUsed} days</strong> (Remaining: {empDetails.slRemaining})</p>
                          </div>
                        </div>
                      </div>

                      {/* INDIVIDUAL LEAVE HISTORY TABLE */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold text-[13px] flex items-center gap-2 text-slate-900 dark:text-slate-100">
                            <ClipboardList className="w-4 h-4 text-purple-500" /> Leave Records for {selectedEmployee.emp_name}
                          </h3>
                          <span className="text-[11px] text-slate-400 font-mono">{empDetails.empLeaveRecords.length} Leave Entries</span>
                        </div>

                        <div className="bg-white dark:bg-slate-900/60 rounded-2xl overflow-hidden border border-slate-200 dark:border-white/5 shadow-sm max-h-[220px] overflow-y-auto">
                          <table className="w-full text-[12px]">
                            <thead className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 sticky top-0 z-10">
                              <tr>
                                <th className="text-left px-3 py-2 text-slate-700 dark:text-slate-300 font-mono text-[11px] font-semibold uppercase tracking-wider">emp id</th>
                                <th className="text-left px-3 py-2 text-slate-700 dark:text-slate-300 font-mono text-[11px] font-semibold uppercase tracking-wider">emplname</th>
                                <th className="text-center px-3 py-2 text-slate-700 dark:text-slate-300 font-mono text-[11px] font-semibold uppercase tracking-wider">leave value</th>
                                <th className="text-center px-3 py-2 text-slate-700 dark:text-slate-300 font-mono text-[11px] font-semibold uppercase tracking-wider">leave type</th>
                                <th className="text-center px-3 py-2 text-slate-700 dark:text-slate-300 font-mono text-[11px] font-semibold uppercase tracking-wider">start date</th>
                                <th className="text-center px-3 py-2 text-slate-700 dark:text-slate-300 font-mono text-[11px] font-semibold uppercase tracking-wider">end date</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                              {empDetails.empLeaveRecords.length === 0 ? (
                                <tr>
                                  <td colSpan={6} className="text-center py-6 text-slate-500 dark:text-slate-400">No leave records registered for this employee</td>
                                </tr>
                              ) : (
                                empDetails.empLeaveRecords.map((r: any, idx: any) => (
                                  <tr key={idx} className="border-b border-slate-100 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-slate-800/30 text-slate-800 dark:text-slate-200 transition-colors">
                                    <td className="px-3 py-2 font-mono text-slate-900 dark:text-slate-100 font-semibold">{r['emp id']}</td>
                                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">{r['emplname']}</td>
                                    <td className="px-3 py-2 text-center font-mono font-bold text-amber-600 dark:text-amber-400">{r['leave value']}</td>
                                    <td className="px-3 py-2 text-center">
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${r['leave type'] === 'PL' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20' :
                                        r['leave type'] === 'CL' ? 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20' :
                                          'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20'
                                        }`}>
                                        {r['leave type']}
                                      </span>
                                    </td>
                                    <td className="px-3 py-2 text-center font-mono text-slate-600 dark:text-slate-400">{r['start date']}</td>
                                    <td className="px-3 py-2 text-center font-mono text-slate-600 dark:text-slate-400">{r['end date']}</td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>

                        {/* Form to Log New Leave */}
                        {SecurityGates.canManageLeaves(user) ? (
                          <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl p-3.5 space-y-2.5 border border-slate-200 dark:border-white/5">
                            <h4 className="font-semibold text-[12px] flex items-center gap-1.5 text-emerald-800 dark:text-emerald-400">
                              <PlusCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Log / Add New Leave Record for Employee
                            </h4>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 text-[11px]">
                              <div>
                                <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1 font-bold">Leave Type</label>
                                <select
                                  value={newLeaveForm.leaveType}
                                  onChange={e => setNewLeaveForm({ ...newLeaveForm, leaveType: e.target.value })}
                                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 text-slate-900 dark:text-slate-100 outline-none focus:border-blue-600"
                                >
                                  <option value="PL" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100">PL (Privilege Leave)</option>
                                  <option value="CL" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100">CL (Casual Leave)</option>
                                  <option value="SL" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100">SL (Sick Leave)</option>
                                </select>
                              </div>

                              <div>
                                <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1 font-bold">Leave Value</label>
                                <select
                                  value={newLeaveForm.leaveValue}
                                  onChange={e => setNewLeaveForm({ ...newLeaveForm, leaveValue: Number(e.target.value) })}
                                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 text-slate-900 dark:text-slate-100 outline-none font-mono focus:border-blue-600"
                                >
                                  <option value={1} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100">1 (Full Day)</option>
                                  <option value={0.5} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100">0.5 (Half Day)</option>
                                  <option value={0.25} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100">0.25 (Quarter Day)</option>
                                </select>
                              </div>

                              <div>
                                <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1 font-bold">Start Date</label>
                                <input
                                  type="date"
                                  value={newLeaveForm.startDate}
                                  onChange={e => setNewLeaveForm({ ...newLeaveForm, startDate: e.target.value, endDate: e.target.value })}
                                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 text-slate-900 dark:text-slate-100 outline-none font-mono focus:border-blue-600"
                                />
                              </div>

                              <div className="flex items-end">
                                <button
                                  onClick={addManualLeaveEntry}
                                  className="w-full material-btn-success py-1.5 rounded-xl font-semibold flex items-center justify-center gap-1"
                                >
                                  <Plus className="w-3.5 h-3.5" /> Save Leave Entry
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="bg-blue-50/50 dark:bg-blue-950/30 rounded-2xl p-2.5 border border-blue-100 dark:border-blue-900/30 text-blue-800 dark:text-blue-300 text-[11px] font-medium text-center">
                            ℹ️ Manual leave override logging is locked in View-Only mode.
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 3: BIOMETRIC RECORDS */}
                  {employeeDetailTab === 'biometric' && (
                    <div className="space-y-3 animate-fadeIn">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-[13px] flex items-center gap-2 text-slate-900 dark:text-slate-100">
                          <Clock className="w-4 h-4 text-emerald-500" /> Biometric Punch Records for {selectedEmployee.emp_name}
                        </h3>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono bg-slate-100 dark:bg-slate-800/80 px-2.5 py-0.5 rounded-full border border-slate-200 dark:border-white/10">
                            {(empDetails.empDaily || []).filter((d: any) => (d.first_punch && d.first_punch !== '00:00:00') || (d.in_time && d.in_time !== '00:00:00')).length} Days Punched
                          </span>
                          {(() => {
                            const multiDays = (empDetails.empDaily || []).filter((d: any) => {
                              const pCount = d.punch_count || (d.all_punches ? d.all_punches.length : 0);
                              if (pCount > 2) return true;
                              const rawPR = String(d.punch_records || '');
                              const matches = rawPR.match(/\d{1,2}:\d{2}(?::\d{2})?/g);
                              return matches && matches.length > 2;
                            }).length;
                            return multiDays > 0 ? (
                              <span className="text-[11px] font-mono font-semibold bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
                                {multiDays} Multi-Punch Day{multiDays > 1 ? 's' : ''}
                              </span>
                            ) : null;
                          })()}
                        </div>
                      </div>

                      <div className="bg-white dark:bg-slate-900/60 rounded-2xl overflow-hidden border border-slate-200 dark:border-white/5 shadow-sm max-h-[460px] overflow-y-auto">
                        <table className="w-full text-[12px]">
                          <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 z-10">
                            <tr>
                              <th className="text-left px-3 py-2.5 text-slate-700 dark:text-slate-300 font-mono text-[11px] font-semibold uppercase tracking-wider">Date</th>
                              <th className="text-center px-3 py-2.5 text-slate-700 dark:text-slate-300 font-mono text-[11px] font-semibold uppercase tracking-wider">Status</th>
                              <th className="text-center px-3 py-2.5 text-slate-700 dark:text-slate-300 font-mono text-[11px] font-semibold uppercase tracking-wider">In Time</th>
                              <th className="text-center px-3 py-2.5 text-slate-700 dark:text-slate-300 font-mono text-[11px] font-semibold uppercase tracking-wider">Out Time</th>
                              <th className="text-center px-3 py-2.5 text-slate-700 dark:text-slate-300 font-mono text-[11px] font-semibold uppercase tracking-wider">Duration</th>
                              <th className="text-left px-3 py-2.5 text-slate-700 dark:text-slate-300 font-mono text-[11px] font-semibold uppercase tracking-wider">Punch Sequence &amp; All Punches</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-mono">
                            {(() => {
                              const dailyLogs = [...(empDetails.empDaily || [])].sort((a: any, b: any) => String(a.date || '').localeCompare(String(b.date || '')));

                              const rowsToRender = (processed?.allDates && processed.allDates.length > 0)
                                ? processed.allDates.map((dateStr: string) => {
                                  const found = dailyLogs.find((l: any) => l.date === dateStr);
                                  if (found) return found;

                                  const selMatrixRow = (processed?.matrix || []).find((m: any) => String(m.emp_id) === String(selectedEmployee?.emp_id)) || {};
                                  const rawStatus = (selectedEmployee && selectedEmployee[dateStr] !== undefined)
                                    ? selectedEmployee[dateStr]
                                    : (selMatrixRow[dateStr] || '-');
                                  const empObj = (processed?.employees || store.employees || []).find((e: any) => String(e.emp_id) === String(selectedEmployee.emp_id));
                                  const empDoj = selectedEmployee.doj || empObj?.doj || selMatrixRow.doj || null;
                                  const status = resolveAttendanceStatus(rawStatus, dateStr, empDoj, null, processed?.lastRecordedDateStr);

                                  return {
                                    date: dateStr,
                                    emp_id: selectedEmployee.emp_id,
                                    emp_name: selectedEmployee.emp_name,
                                    status: status,
                                    first_punch: '-',
                                    last_punch: '-',
                                    in_time: '-',
                                    out_time: '-',
                                    duration: '-',
                                    work_hours: 0,
                                    all_punches: [],
                                    punch_details: [],
                                    punch_records: ''
                                  };
                                })
                                : dailyLogs;

                              if (rowsToRender.length === 0) {
                                return (
                                  <tr>
                                    <td colSpan={6} className="text-center py-8 text-slate-500 dark:text-slate-400 font-sans">
                                      No punch records registered for this employee
                                    </td>
                                  </tr>
                                );
                              }

                              return rowsToRender.map((d: any, idx: number) => {
                                const hasInP = (d.first_punch && d.first_punch !== '00:00:00') || (d.in_time && d.in_time !== '00:00:00');
                                const firstP = d.first_punch && d.first_punch !== '00:00:00' ? d.first_punch : (d.in_time && d.in_time !== '00:00:00' ? d.in_time : '-');

                                const dRawPR = String(d.punch_records || '');
                                const dMatches = [...dRawPR.matchAll(/(\d{1,2}:\d{2}(?::\d{2})?)\s*(?:\(([a-zA-Z]+)\))?/g)];

                                let punchDetails = (d.punch_details && d.punch_details.length > 0)
                                  ? d.punch_details
                                  : (dMatches.length > 0
                                    ? dMatches.map((m, mIdx) => ({
                                      time: m[1],
                                      type: (m[2] ? m[2].toLowerCase() : (mIdx % 2 === 1 ? 'out' : 'in')) as 'in' | 'out'
                                    }))
                                    : []);

                                const dDistinctOut = d.out_time && d.out_time !== '00:00:00' && d.out_time !== d.in_time ? d.out_time : null;
                                const dValidLast = d.last_punch && d.last_punch !== '00:00:00' && d.last_punch !== firstP ? d.last_punch : null;
                                const lastP = (d.all_punches && d.all_punches.length > 1)
                                  ? d.all_punches[d.all_punches.length - 1]
                                  : (punchDetails.length > 1 ? punchDetails[punchDetails.length - 1].time : (dDistinctOut || dValidLast));

                                const hasOutP = Boolean(lastP && lastP !== firstP);

                                if (punchDetails.length === 0) {
                                  if (hasInP && firstP !== '-') punchDetails.push({ time: firstP, type: 'in' });
                                  if (hasOutP && lastP) punchDetails.push({ time: lastP, type: 'out' });
                                }

                                const statusBadge = d.status || 'A';

                                let durationText = d.duration || '';
                                if (!durationText && d.work_hours) {
                                  const hrs = Math.floor(d.work_hours);
                                  const mins = Math.round((d.work_hours - hrs) * 60);
                                  durationText = `${hrs}h ${mins}m`;
                                } else if (durationText && durationText.includes(':')) {
                                  const [h, m] = durationText.split(':').map(Number);
                                  durationText = `${h}h ${m}m`;
                                }

                                return (
                                  <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 text-slate-800 dark:text-slate-200 transition-colors">
                                    <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                      {d.date} <span className="text-[10px] text-slate-400 font-sans">({new Date(d.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })})</span>
                                    </td>
                                    <td className="px-3 py-2.5 text-center">
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${statusBadge === 'P' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20' :
                                        statusBadge === '3/4P' ? 'bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20' :
                                          statusBadge === '1/2P' ? 'bg-yellow-500/10 text-yellow-800 dark:text-yellow-300 border-yellow-500/20' :
                                            statusBadge === 'WO' || statusBadge === 'H' ? 'bg-slate-500/10 text-slate-700 dark:text-slate-400 border-slate-500/20' :
                                              'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20'
                                        }`}>
                                        {statusBadge}
                                      </span>
                                    </td>
                                    <td className={`px-3 py-2.5 text-center ${firstP !== '-' ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-400'}`}>
                                      {firstP}
                                    </td>
                                    <td className="px-3 py-2.5 text-center">
                                      {hasOutP ? (
                                        <span className="text-amber-600 dark:text-amber-400 font-bold">{lastP}</span>
                                      ) : hasInP ? (
                                        <span className="text-rose-500 dark:text-rose-400 font-sans text-[11px] italic font-semibold">No punch out time</span>
                                      ) : (
                                        <span className="text-slate-400">-</span>
                                      )}
                                    </td>
                                    <td className="px-3 py-2.5 text-center font-bold text-slate-700 dark:text-slate-300">
                                      {durationText || (d.work_hours ? `${d.work_hours} hrs` : '-')}
                                    </td>
                                    <td className="px-3 py-2.5 text-left">
                                      {punchDetails.length === 0 ? (
                                        <span className="text-slate-400">-</span>
                                      ) : (
                                        <div className="flex flex-wrap items-center gap-1.5 py-0.5">
                                          {punchDetails.length > 2 && (
                                            <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold font-sans uppercase tracking-wider bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 shrink-0">
                                              {punchDetails.length} Punches
                                            </span>
                                          )}
                                          {punchDetails.map((p: any, pIdx: number) => (
                                            <React.Fragment key={pIdx}>
                                              {pIdx > 0 && <span className="text-slate-400 text-[10px] font-sans shrink-0">→</span>}
                                              <span
                                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-mono font-semibold border ${p.type === 'in'
                                                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                                                  : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25'
                                                  }`}
                                                title={`Punch ${pIdx + 1}: ${p.time} (${p.type.toUpperCase()})`}
                                              >
                                                <span className={`w-1.5 h-1.5 rounded-full ${p.type === 'in' ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                                                <span>{p.time}</span>
                                                <span className="text-[9px] uppercase font-bold opacity-75 font-sans">({p.type})</span>
                                              </span>
                                            </React.Fragment>
                                          ))}
                                        </div>
                                      )}
                                    </td>
                                  </tr>
                                );
                              });
                            })()}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>

                {/* Modal Footer */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-white/10 flex-shrink-0">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Switch sections above to navigate without scrolling.
                  </span>
                  <button
                    onClick={() => setSelectedEmployee(null)}
                    className="bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-white dark:border dark:border-white/10 px-5 py-2 rounded-xl text-[12px] font-semibold shadow-sm transition-all active:scale-95"
                  >
                    Close Detail View
                  </button>
                </div>

                {/* Floating Hover Card Portal for Daily Calendar Grid: 100% immune to clipping */}
                {calendarHoverCard && createPortal(
                  <div
                    style={{
                      position: 'fixed',
                      left: `${Math.max(130, Math.min(window.innerWidth - 130, calendarHoverCard.x))}px`,
                      top: `${calendarHoverCard.y}px`,
                      transform: calendarHoverCard.placement === 'top' ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
                      zIndex: 99999,
                      pointerEvents: 'none'
                    }}
                    className="w-[250px] p-3 rounded-2xl shadow-2xl backdrop-blur-xl border text-left cursor-default transition-all duration-150 bg-white dark:bg-[#111726] text-slate-800 dark:text-slate-100 border-slate-200/90 dark:border-white/10 shadow-slate-900/15 dark:shadow-black/80"
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between gap-1.5 pb-2 border-b border-slate-100 dark:border-white/10">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-400 shrink-0" />
                        <span className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                          {calendarHoverCard.data.formattedDate}
                        </span>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold font-mono border shrink-0 ${calendarHoverCard.data.displayStatus === 'P' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30' :
                        calendarHoverCard.data.displayStatus === '3/4P' || calendarHoverCard.data.displayStatus === '¾P' ? 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-500/30' :
                          calendarHoverCard.data.displayStatus === '1/2P' || calendarHoverCard.data.displayStatus === '½P' || calendarHoverCard.data.displayStatus === 'HD' ? 'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-500/20 dark:text-yellow-300 dark:border-yellow-500/30' :
                            calendarHoverCard.data.displayStatus === 'A' ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30' :
                              calendarHoverCard.data.displayStatus === 'WO' || calendarHoverCard.data.displayStatus === 'H' ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30' :
                                'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-white/10'
                        }`}>
                        {calendarHoverCard.data.displayStatus}
                      </span>
                    </div>

                    {/* Details */}
                    <div className="py-2 space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-sans text-[11px]">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span> Punch In:
                        </span>
                        <span className={`font-mono font-bold ${calendarHoverCard.data.firstPunch ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}>
                          {calendarHoverCard.data.firstPunch || '--:--'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-sans text-[11px]">
                          <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span> Punch Out:
                        </span>
                        {calendarHoverCard.data.hasOutPunch ? (
                          <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{calendarHoverCard.data.lastPunch}</span>
                        ) : calendarHoverCard.data.hasInPunch ? (
                          <span className="text-[10px] text-rose-500 dark:text-rose-400 font-medium italic">No punch out</span>
                        ) : (
                          <span className="font-mono text-slate-400 dark:text-slate-500">--:--</span>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/10">
                        <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-sans text-[11px]">
                          <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400 shrink-0" /> Duration:
                        </span>
                        <span className={`font-mono font-bold ${calendarHoverCard.data.duration !== '-' ? 'text-sky-700 dark:text-cyan-400' : 'text-slate-400 dark:text-slate-500'}`}>
                          {calendarHoverCard.data.duration}
                        </span>
                      </div>
                    </div>

                    {/* Multi-Punch preview if > 2 punches */}
                    {calendarHoverCard.data.punches.length > 2 && (
                      <div className="pt-2 border-t border-slate-100 dark:border-white/10">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[9.5px] uppercase tracking-wider font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                            All Punches ({calendarHoverCard.data.punches.length})
                          </span>
                          <span className="text-[9px] text-slate-500 dark:text-slate-400 font-sans">Multi-Punch Day</span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {calendarHoverCard.data.punches.map((p: any, pIdx: number) => (
                            <span
                              key={pIdx}
                              className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold border ${p.type === 'in'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                                : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
                                }`}
                            >
                              {p.time.substring(0, 5)} {p.type.toUpperCase()}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Footer click hint */}
                    {calendarHoverCard.data.hasInPunch && (
                      <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-[9.5px] text-slate-500 dark:text-slate-400 font-sans">
                        <span>Click cell to view in Biometrics</span>
                        <span className="text-indigo-600 dark:text-indigo-400 font-bold">→</span>
                      </div>
                    )}
                  </div>,
                  document.body
                )}

              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Toast popup */}
        <AnimatePresence>
          {toast && (
            <motion.div initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }} className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white rounded-full px-5 py-3 flex items-center gap-3 shadow-2xl border border-slate-800">
              <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center">
                {toast.type === 'error' ? <AlertCircle className="w-4 h-4 text-rose-400" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
              </div>
              <span className="text-[13px] font-medium max-w-[420px] truncate text-white">{toast.msg}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
