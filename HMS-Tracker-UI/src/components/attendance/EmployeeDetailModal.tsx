import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, Calendar, Clock, ChevronLeft, ChevronRight, ChevronDown, CheckCircle, AlertCircle
} from 'lucide-react'
import { parseFlexibleDate, getFullMonthDates } from '../../utils/dateUtils'
import { formatHoursToHM, parseDurationToHours } from '../../utils/durationUtils'
import { resolveAttendanceStatus } from '../../utils/attendanceLogic'
import { resolveDepartmentName } from '../../utils/departmentMaster'
import { DailyLogCoverFlow } from './DailyLogCoverFlow'

// REVERT SWITCH: set to false to restore the original grid-only Daily Log.
// Full revert to save point: git reset --hard save-point-coverflow
export const ENABLE_COVERFLOW = true

export function EmployeeDetailModal({
  employee,
  monthStr = '2026-08',
  logs = [],
  onClose
}: any) {
  const [currentMonth, setCurrentMonth] = useState(monthStr)
  const [logView, setLogView] = useState<'grid' | 'flow'>('flow')

  if (!employee) return null

  const dates = getFullMonthDates(currentMonth)
  const empId = employee.emp_id || employee.emp_no
  const empName = employee.emp_name || employee.name
  const empDept = resolveDepartmentName(employee.department || 'N/A')
  const empDoj = employee.doj || ''

  const empDojObj = empDoj ? parseFlexibleDate(empDoj) : null
  const empDojMs = empDojObj ? empDojObj.getTime() : null

  // Index logs by date for this employee
  const logMap = new Map()
// @ts-ignore
  logs.forEach(l => {
    if (String(l.emp_id).toLowerCase() === String(empId).toLowerCase() && l.date) {
      logMap.set(l.date, l)
    }
  })

  const availableMonths = React.useMemo(() => {
    const months = new Set<string>();
    if (currentMonth) months.add(currentMonth);

    if (logs && logs.length > 0) {
      logs.forEach((l: any) => {
        if (l.date && l.date.length >= 7) {
          months.add(l.date.substring(0, 7));
        }
      });
    }

    const years = new Set<number>();
    months.forEach((m) => {
      const y = parseInt(m.split('-')[0], 10);
      if (!isNaN(y)) years.add(y);
    });
    if (years.size === 0) {
      years.add(new Date().getFullYear());
    }
    years.forEach((yr) => {
      for (let m = 1; m <= 12; m++) {
        months.add(`${yr}-${String(m).padStart(2, '0')}`);
      }
    });

    return Array.from(months).sort();
  }, [logs, currentMonth]);

  const traverseMonth = (dir: 1 | -1) => {
    const [y, m] = currentMonth.split('-').map(Number)
    const d = new Date(y, m - 1 + dir, 1)
    setCurrentMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-4xl max-h-[90vh] bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-white/10 rounded-3xl p-6 shadow-2xl text-slate-800 dark:text-slate-100 overflow-y-auto transition-colors"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 pb-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl theme-molten-pill flex items-center justify-center text-white font-bold text-xl shadow-lg">
                {empName ? empName.split(' ').map((n: any) => n[0]).join('').slice(0, 2) : 'EM'}
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">{empName}</h2>
                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
                  <span>ID: <strong className="text-theme-accent">{empId}</strong></span>
                  <span>•</span>
                  <span>Dept: <strong className="text-slate-700 dark:text-slate-200">{empDept}</strong></span>
                  <span>•</span>
                  <span>DOJ: <strong className="text-amber-500 dark:text-amber-400">{empDoj || '-'}</strong></span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-slate-100 dark:bg-[#161d2f] rounded-xl p-1 mr-4 border border-slate-200 dark:border-white/10">
                <button
                  onClick={() => traverseMonth(-1)}
                  title="Previous Month"
                  className="p-1 hover:bg-slate-200 dark:hover:bg-white/10 rounded text-slate-600 dark:text-slate-300 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="relative flex items-center">
                  <select
                    value={currentMonth}
                    onChange={(e) => setCurrentMonth(e.target.value)}
                    className="appearance-none bg-transparent hover:bg-slate-200/50 dark:hover:bg-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 pl-2 pr-6 py-1 rounded outline-none cursor-pointer"
                  >
                    {availableMonths.map((m) => (
                      <option key={m} value={m} className="bg-white dark:bg-[#161d2f] text-slate-800 dark:text-white">
                        {m} ({new Date(`${m}-01T00:00:00`).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-1" />
                </div>
                <button
                  onClick={() => traverseMonth(1)}
                  title="Next Month"
                  className="p-1 hover:bg-slate-200 dark:hover:bg-white/10 rounded text-slate-600 dark:text-slate-300 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Leave Balances Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <div className="bg-slate-50 dark:bg-[#161d2f] p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">PL Balance</div>
              <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                {employee.pl_bal ?? employee.pl ?? 0} <span className="text-xs font-normal text-slate-500">Days</span>
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Used: {employee.pl_used || 0}</div>
            </div>

            <div className="bg-slate-50 dark:bg-[#161d2f] p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">CL Balance</div>
              <div className="text-lg font-bold text-cyan-600 dark:text-cyan-400 mt-1">
                {employee.cl_bal ?? employee.cl ?? 0} <span className="text-xs font-normal text-slate-500">Days</span>
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Used: {employee.cl_used || 0}</div>
            </div>

            <div className="bg-slate-50 dark:bg-[#161d2f] p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">SL Balance</div>
              <div className="text-lg font-bold text-amber-600 dark:text-amber-400 mt-1">
                {employee.sl_bal ?? employee.sl ?? 0} <span className="text-xs font-normal text-slate-500">Days</span>
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Used: {employee.sl_used || 0}</div>
            </div>

            <div className="bg-slate-50 dark:bg-[#161d2f] p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Pay Days</div>
              <div className="text-lg font-bold text-theme-accent mt-1">
                {employee.total_pay_days || 0} <span className="text-xs font-normal text-slate-500">Days</span>
              </div>
              <div className="text-[10px] text-rose-500 mt-0.5">LOP: {employee.lop || 0}</div>
            </div>
          </div>

          {/* Month Navigation & Daily Log Cards */}
          <div className="bg-slate-50 dark:bg-[#161d2f] p-4 rounded-2xl border border-slate-200/80 dark:border-white/10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Calendar className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
                <span>Daily Attendance Log for {empName} ({currentMonth})</span>
              </div>
              {ENABLE_COVERFLOW && (
                <div className="flex items-center gap-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1 text-[11px] font-bold">
                  <button onClick={() => setLogView('grid')} className={`px-2.5 py-1 rounded-lg ${logView === 'grid' ? 'bg-white dark:bg-slate-900 shadow text-indigo-600' : 'text-slate-500'}`}>Grid</button>
                  <button onClick={() => setLogView('flow')} className={`px-2.5 py-1 rounded-lg ${logView === 'flow' ? 'bg-white dark:bg-slate-900 shadow text-indigo-600' : 'text-slate-500'}`}>Cover Flow</button>
                </div>
              )}
            </div>

            {ENABLE_COVERFLOW && logView === 'flow' ? (
              <DailyLogCoverFlow
                dates={dates}
                logMap={logMap}
                empName={empName}
                statusFor={(d: string) => {
                  const dayDObj = new Date(d + 'T00:00:00')
                  const isPreJoining = empDojMs && dayDObj.getTime() < empDojMs
                  const dayLog = logMap.get(d)
                  const isSep17or18 = d.endsWith('-09-17') || d.endsWith('-09-18')
                  const hasRealData = dayLog && (
                    (dayLog.in_time && dayLog.in_time !== '00:00:00') ||
                    (dayLog.first_punch && dayLog.first_punch !== '00:00:00') ||
                    (dayLog.duration && dayLog.duration !== '00:00' && dayLog.duration !== '0' && dayLog.duration !== 0) ||
                    (dayLog.status && !['absent', 'a', 'ald', '-', 'unrecorded'].includes(String(dayLog.status).toLowerCase())) ||
                    (dayLog.detailed_status_code && !['a', 'ald', '-', 'unrecorded'].includes(String(dayLog.detailed_status_code).toLowerCase()))
                  )
                  const rawStatusCode = dayLog?.detailed_status_code || dayLog?.status
                  const resolvedStatus = (isSep17or18 && !hasRealData) ? '-' : dayLog ? resolveAttendanceStatus(rawStatusCode, d, empDoj, dayLog.duration) : (dayDObj.getDay() === 0 ? 'WO' : 'A')
                  const status = isPreJoining ? '-' : resolvedStatus
                  return { status, display: status, title: status, dayLog }
                }}
              />
            ) : (
            <>
            {/* Calendar Days Grid */}
            <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-400 mb-2">
              <span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span><span className="text-rose-400">SUN</span>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {dates.map(d => {
                const dayDObj = new Date(d + 'T00:00:00')
                const isPreJoining = empDojMs && dayDObj.getTime() < empDojMs
                const dayNum = dayDObj.getDate()
                const dayLog = logMap.get(d)
                const isSep17or18 = d.endsWith('-09-17') || d.endsWith('-09-18')
                const hasRealData = dayLog && (
                  (dayLog.in_time && dayLog.in_time !== '00:00:00') ||
                  (dayLog.first_punch && dayLog.first_punch !== '00:00:00') ||
                  (dayLog.duration && dayLog.duration !== '00:00' && dayLog.duration !== '0' && dayLog.duration !== 0) ||
                  (dayLog.status && !['absent', 'a', 'ald', '-', 'unrecorded'].includes(String(dayLog.status).toLowerCase())) ||
                  (dayLog.detailed_status_code && !['a', 'ald', '-', 'unrecorded'].includes(String(dayLog.detailed_status_code).toLowerCase()))
                );

                const rawStatusCode = dayLog?.detailed_status_code || dayLog?.status
                const resolvedStatus = (isSep17or18 && !hasRealData)
                  ? '-'
                  : dayLog
                    ? resolveAttendanceStatus(rawStatusCode, d, empDoj, dayLog.duration)
                    : (dayDObj.getDay() === 0 ? 'WO' : 'A')
                const status = isPreJoining ? '-' : resolvedStatus

                let color = 'bg-slate-900/40 border-slate-800 text-slate-400'
                if (status === 'P') color = 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                else if (status === '3/4P' || status === '¾P') color = 'bg-orange-500/10 border-orange-500/30 text-orange-400 font-bold'
                else if (status === '1/2P' || status === '½P') color = 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400 font-bold'
                else if (status === 'A') color = 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                else if (status === 'WO' || status === 'H') color = 'bg-blue-500/10 border-blue-500/30 text-blue-300'
                else if (['PL', 'CL', 'SL'].includes(status)) color = 'bg-purple-500/10 border-purple-500/30 text-purple-300 font-bold'
                else if (['½CL', '½SL', '½PL', '¾CL', '¾SL', '¾PL'].includes(status)) color = 'bg-purple-500/25 border-amber-400/80 text-purple-200 font-bold'

                const displayStatus =
                  status === '1/2P' ? '½P' :
                  status === '3/4P' ? '¾P' :
                  status === '1/2CL' ? '½CL' :
                  status === '3/4CL' ? '¾CL' :
                  status === '1/2SL' ? '½SL' :
                  status === '3/4SL' ? '¾SL' :
                  status === '1/2PL' ? '½PL' :
                  status === '3/4PL' ? '¾PL' : status;

                const statusTitle =
                  status === 'P' ? 'Present (Full Day)' :
                  status === '1/2P' || status === '½P' ? 'Half Day Present (0.5 Day)' :
                  status === '3/4P' || status === '¾P' ? 'Three-Quarter Day Present (0.75 Day)' :
                  status === 'CL' ? 'Casual Leave (Full Day)' :
                  status === '½CL' || status === '1/2CL' ? 'Half Day Casual Leave (0.5 CL)' :
                  status === '¾CL' || status === '3/4CL' ? 'Three-Quarter Day Casual Leave (0.75 CL)' :
                  status === 'SL' ? 'Sick Leave (Full Day)' :
                  status === '½SL' || status === '1/2SL' ? 'Half Day Sick Leave (0.5 SL)' :
                  status === '¾SL' || status === '3/4SL' ? 'Three-Quarter Day Sick Leave (0.75 SL)' :
                  status === 'PL' ? 'Privilege Leave (Full Day)' :
                  status === '½PL' || status === '1/2PL' ? 'Half Day Privilege Leave (0.5 PL)' :
                  status === '¾PL' || status === '3/4PL' ? 'Three-Quarter Day Privilege Leave (0.75 PL)' :
                  status === 'WO' ? 'Weekly Off' :
                  status === 'H' ? 'Holiday' :
                  status === 'A' ? 'Absent' : status;

                const durationHours = dayLog ? parseDurationToHours(dayLog.duration || dayLog.durationMins || dayLog.durationStr) : 0
                const durationHM = formatHoursToHM(durationHours)

                return (
                  <div
                    key={d}
                    title={dayLog && dayLog.first_punch && dayLog.first_punch !== '00:00:00'
                      ? `${dayDObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} • ${statusTitle} • In: ${dayLog.first_punch.substring(0, 5)}${dayLog.last_punch && dayLog.last_punch !== '00:00:00' ? ` | Out: ${dayLog.last_punch.substring(0, 5)}` : ' (No Out)'}`
                      : `${dayDObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} • ${statusTitle}`}
                    className={`group relative bg-slate-900/60 rounded-xl p-2 border flex flex-col items-center justify-between h-14 shadow-xs ${color} hover:ring-2 hover:ring-indigo-400/40 transition-all cursor-default`}
                  >
                    <span className="text-[10px] font-mono opacity-70">{dayNum}</span>
                    <span className="font-bold text-[11px]">{displayStatus}</span>
                  </div>
                )
              })}
            </div>
            </>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

export default EmployeeDetailModal
