import React, { useState, useMemo } from 'react'
import { Search, SlidersHorizontal, Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { getFullMonthDates } from '../../utils/dateUtils'
import { useAttendanceStore } from '../../store/AttendanceStore'
import { resolveAttendanceStatus } from '../../utils/attendanceLogic'
import { resolveDepartmentName, formatDepartmentLabel, sortDepartments } from '../../utils/departmentMaster'
import { useOnScrollLoad } from '../../hooks/useOnScrollLoad'

export function DailyAttendanceMatrix({ onSelectEmployee }: any) {
  const store = useAttendanceStore()
  const { employees, attendanceLogs, selectedMonth, setSelectedMonth, leaveBalances } = store

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDepartment, setSelectedDepartment] = useState('')
  
  // Drill-down Modal state
  const [modalEmployee, setModalEmployee] = useState<any>(null)

  const dates = getFullMonthDates(selectedMonth)

  // Departments list for filter
  const departments = useMemo(() => {
    const set = new Set<string>()
    employees.filter(e => (e.status || 'Working') === 'Working').forEach(e => {
      const d = resolveDepartmentName(e.department)
      if (d && d !== 'ALL' && d !== 'all') set.add(d)
    })
    return sortDepartments(Array.from(set))
  }, [employees])

  // Find the last recorded date in the database to use as a cutoff for future dates
  const lastRecordedDateStr = useMemo(() => {
    if (!attendanceLogs || attendanceLogs.length === 0) return null;
    let max = attendanceLogs[0].date;
    for (let i = 1; i < attendanceLogs.length; i++) {
      if (attendanceLogs[i].date > max) max = attendanceLogs[i].date;
    }
    return max;
  }, [attendanceLogs]);

  // Pre-index per-employee latest recorded date
  const empLastRecordedDateMap = useMemo(() => {
    const map = new Map<string, string>();
    attendanceLogs.forEach(l => {
      if (l.date && l.emp_id) {
        const rawId = String(l.emp_id);
        const normId = rawId.replace(/^0+/, '').split('.')[0];
        const cur = map.get(rawId);
        if (!cur || l.date > cur) {
          map.set(rawId, l.date);
          if (normId) map.set(normId, l.date);
        }
      }
    });
    return map;
  }, [attendanceLogs]);

  // Build matrix rows: only working employees
  const matrixRows = useMemo(() => {
    return employees.filter((emp: any) => {
      const isWorking = (emp.status || 'Working') === 'Working'
      if (!isWorking) return false
      const matchesSearch = !searchTerm || 
        (emp.emp_name && emp.emp_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (emp.emp_id && String(emp.emp_id).toLowerCase().includes(searchTerm.toLowerCase()))
      const matchesDept = !selectedDepartment || 
        emp.department === selectedDepartment || 
        resolveDepartmentName(emp.department) === resolveDepartmentName(selectedDepartment)
      return matchesSearch && matchesDept
    })
  }, [employees, searchTerm, selectedDepartment])

  const {
    visibleItems: visibleMatrixRows,
    hasMore,
    loadedCount,
    totalCount,
    containerRef,
    sentinelRef,
    handleScroll
  } = useOnScrollLoad(matrixRows, {
    initialLimit: 35,
    batchSize: 25,
    thresholdPx: 300,
    resetDeps: [searchTerm, selectedDepartment, selectedMonth]
  })

  // Pre-index logs for the selected month to speed up matrix rendering
  const logMap = useMemo(() => {
    const map = new Map<string, any>()
    attendanceLogs.forEach(l => {
      if (l.date && l.date.startsWith(selectedMonth)) {
        map.set(`${String(l.emp_id)}_${l.date}`, l)
      }
    })
    return map
  }, [attendanceLogs, selectedMonth])

  // Pre-index DOJ for all employees
  const dojMap = useMemo(() => {
    const map = new Map<string, any>();
    (employees || []).forEach((e: any) => {
      const rawId = String(e.emp_id || '')
      const normId = rawId.replace(/^0+/, '').split('.')[0]
      const dojVal = e.doj || null
      if (dojVal) {
        if (rawId) map.set(rawId, dojVal)
        if (normId) map.set(normId, dojVal)
        if (e.emp_code) map.set(String(e.emp_code), dojVal)
        if (e.emp_name) map.set(String(e.emp_name).trim().toUpperCase(), dojVal)
      }
    })
    return map
  }, [employees])

  const handlePrevMonth = () => {
    const [y, m] = selectedMonth.split('-').map(Number)
    let newM = m - 1
    let newY = y
    if (newM < 1) { newM = 12; newY -= 1 }
    setSelectedMonth(`${newY}-${String(newM).padStart(2, '0')}`)
  }

  const handleNextMonth = () => {
    const [y, m] = selectedMonth.split('-').map(Number)
    let newM = m + 1
    let newY = y
    if (newM > 12) { newM = 1; newY += 1 }
    setSelectedMonth(`${newY}-${String(newM).padStart(2, '0')}`)
  }

  const handleRowClick = (emp: any) => {
    setModalEmployee(emp)
    if (onSelectEmployee) onSelectEmployee(emp)
  }

  return (
    <div className="bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-white/10 rounded-2xl p-6 shadow-sm dark:shadow-2xl space-y-6 relative transition-colors duration-200">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200/80 dark:border-white/10 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-theme-accent" />
            Daily Attendance Matrix
          </h2>
          <div className="flex items-center gap-3 mt-2">
            <button onClick={handlePrevMonth} className="p-1 hover:bg-slate-100 dark:hover:bg-white/10 rounded text-slate-500 dark:text-slate-400 cursor-pointer"><ChevronLeft className="w-4 h-4"/></button>
            <span className="text-theme-accent font-bold text-sm">{selectedMonth}</span>
            <button onClick={handleNextMonth} className="p-1 hover:bg-slate-100 dark:hover:bg-white/10 rounded text-slate-500 dark:text-slate-400 cursor-pointer"><ChevronRight className="w-4 h-4"/></button>
            {totalCount > 0 && (
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/10 px-2 py-0.5 rounded-full border border-slate-200/80 dark:border-white/10 ml-2">
                {loadedCount < totalCount ? `${loadedCount} / ${totalCount} employees` : `${totalCount} employees`}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Search */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search employee..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 text-slate-900 dark:text-slate-200 text-xs rounded-xl pl-9 pr-4 py-2 focus:outline-none focus:border-theme-accent transition-colors"
            />
          </div>

          {/* Department Filter */}
          {departments && departments.length > 0 && (
            <div className="relative">
              <SlidersHorizontal className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-slate-200 text-xs rounded-xl pl-8 pr-4 py-2 focus:outline-none focus:border-theme-accent appearance-none cursor-pointer"
              >
                <option value="" className="bg-white dark:bg-[#161d2f] text-slate-800 dark:text-slate-200">All Departments</option>
                {departments.map((dept: any) => (
                  <option key={dept} value={dept} className="bg-white dark:bg-[#161d2f] text-slate-800 dark:text-slate-200">{formatDepartmentLabel(dept)}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Matrix Table */}
      <div 
        ref={containerRef}
        onScroll={handleScroll}
        className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-white/10 max-h-[65vh] overflow-y-auto smooth-scroll-container"
      >
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200/80 dark:border-white/10 bg-slate-100 dark:bg-[#161d2f] sticky top-0 z-20 text-slate-600 dark:text-slate-400 uppercase tracking-wider text-[10px]">
              <th className="p-3 font-semibold min-w-[80px] sticky left-0 bg-slate-100 dark:bg-[#161d2f] z-30">Emp ID</th>
              <th className="p-3 font-semibold min-w-[160px] sticky left-[80px] bg-slate-100 dark:bg-[#161d2f] z-30">Employee Name</th>
              <th className="p-3 font-semibold min-w-[140px]">Department</th>
              {dates.map(d => (
                <th key={d} className="p-2 text-center min-w-[32px] font-mono text-[11px]">
                  {d.split('-')[2]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-slate-700 dark:text-slate-300">
            {matrixRows.length === 0 ? (
              <tr>
                <td colSpan={dates.length + 3} className="text-center py-8 text-slate-500 italic">
                  No attendance records found for this view.
                </td>
              </tr>
            ) : (
              <>
                {visibleMatrixRows.map(row => {
                  const rawId = String(row.emp_id || '')
                  const normId = rawId.replace(/^0+/, '').split('.')[0]
                  const nameKey = String(row.emp_name || '').trim().toUpperCase()
                  const empDoj = row.doj || dojMap.get(rawId) || dojMap.get(normId) || dojMap.get(nameKey) || null
                  
                  return (
                    <tr
                      key={row.emp_id}
                      onClick={() => handleRowClick(row)}
                      className="hover:bg-slate-100 dark:hover:bg-white/[0.04] transition-colors cursor-pointer group"
                    >
                      <td className="p-3 font-mono font-bold text-theme-accent sticky left-0 bg-white dark:bg-[#111726] group-hover:bg-[#f1f5f9] dark:group-hover:bg-[#161d2f] z-10">{row.emp_id}</td>
                      <td className="p-3 font-semibold text-slate-900 dark:text-white sticky left-[80px] bg-white dark:bg-[#111726] group-hover:bg-[#f1f5f9] dark:group-hover:bg-[#161d2f] z-10 whitespace-nowrap">{row.emp_name}</td>
                      <td className="p-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">{resolveDepartmentName(row.department || 'N/A')}</td>
                      {dates.map(d => {
                        const punchDateStr = d
                        const log = logMap.get(`${String(row.emp_id)}_${d}`)
                        
                        const rawRowId = String(row.emp_id || '')
                        const normRowId = rawRowId.replace(/^0+/, '').split('.')[0]
                        const empCutoff = empLastRecordedDateMap.get(rawRowId) || empLastRecordedDateMap.get(normRowId) || lastRecordedDateStr
                        const status = resolveAttendanceStatus(log?.detailed_status_code, punchDateStr, empDoj, log?.duration, empCutoff)

                        let badgeStyle = 'bg-slate-800/50 text-slate-400'
                        if (status === 'P') badgeStyle = 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30'
                        else if (status === '3/4P') badgeStyle = 'bg-orange-500/20 text-orange-400 font-bold border border-orange-500/30'
                        else if (status === '1/2P') badgeStyle = 'bg-yellow-500/20 text-yellow-300 font-bold border border-yellow-500/30'
                        else if (status === 'A') badgeStyle = 'bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30'
                        else if (status === 'WO' || status === 'H') badgeStyle = 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        else if (['PL', 'CL', 'SL'].includes(status)) badgeStyle = 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                        else if (['½CL', '½SL', '½PL', '¾CL', '¾SL', '¾PL'].includes(status)) badgeStyle = 'bg-purple-500/30 text-purple-200 font-bold border border-amber-400/80'
                        else if (status === '-') badgeStyle = 'bg-slate-800/30 text-slate-500 font-medium'

                        return (
                          <td key={d} className="p-1 text-center">
                            <span className={`inline-block px-1 py-0.5 rounded text-[10px] min-w-[22px] ${badgeStyle}`}>
                              {status === '1/2P' ? '½P' : (status === '3/4P' ? '¾P' : status)}
                            </span>
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
                {hasMore && (
                  <tr ref={sentinelRef}>
                    <td colSpan={dates.length + 3} className="py-3 text-center text-xs text-slate-400 bg-slate-900/60 font-sans">
                      <span className="inline-flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
                        Loading more employees on scroll ({loadedCount} of {totalCount})...
                      </span>
                    </td>
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>

      {/* Drill Down Modal */}
      {modalEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-800/50">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-white">{modalEmployee.emp_name} <span className="text-slate-400 text-sm ml-1">({modalEmployee.emp_id})</span></h3>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${modalEmployee.status === 'Resigned' ? 'bg-rose-500/20 text-rose-300 border-rose-500/30' : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'}`}>
                    {modalEmployee.status || 'Working'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">{modalEmployee.department} | {modalEmployee.designation}</p>
              </div>
              <button onClick={() => setModalEmployee(null)} className="text-slate-400 hover:text-white transition-colors p-2 rounded-full hover:bg-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-4 bg-slate-900 flex items-center gap-4 justify-center border-b border-slate-800">
              <button onClick={handlePrevMonth} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 transition-colors"><ChevronLeft className="w-5 h-5" /></button>
              <div className="text-lg font-bold text-indigo-400 min-w-[120px] text-center">{selectedMonth}</div>
              <button onClick={handleNextMonth} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 transition-colors"><ChevronRight className="w-5 h-5" /></button>
            </div>

            <div className="overflow-y-auto p-4 flex-1 bg-slate-950">
              <table className="w-full text-left border-collapse text-sm text-slate-300">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 px-3 font-semibold">Date</th>
                    <th className="py-2 px-3 font-semibold">In Time</th>
                    <th className="py-2 px-3 font-semibold">Out Time</th>
                    <th className="py-2 px-3 font-semibold">Duration</th>
                    <th className="py-2 px-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {dates.map(d => {
                    const punchDateStr = d
                    const rawModalId = String(modalEmployee.emp_id || '')
                    const normModalId = rawModalId.replace(/^0+/, '').split('.')[0]
                    const nameModalKey = String(modalEmployee.emp_name || '').trim().toUpperCase()
                    const empDoj = modalEmployee.doj || dojMap.get(rawModalId) || dojMap.get(normModalId) || dojMap.get(nameModalKey) || null
                    const log = logMap.get(`${String(modalEmployee.emp_id)}_${d}`)
                    const empModalCutoff = empLastRecordedDateMap.get(rawModalId) || empLastRecordedDateMap.get(normModalId) || lastRecordedDateStr
                    const status = resolveAttendanceStatus(log?.detailed_status_code, punchDateStr, empDoj, log?.duration, empModalCutoff)

                    let badgeStyle = 'bg-slate-800/50 text-slate-400'
                    if (status === 'P') badgeStyle = 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30'
                    else if (status === '3/4P') badgeStyle = 'bg-orange-500/20 text-orange-400 font-bold border border-orange-500/30'
                    else if (status === '1/2P') badgeStyle = 'bg-yellow-500/20 text-yellow-300 font-bold border border-yellow-500/30'
                    else if (status === 'A') badgeStyle = 'bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30'
                    else if (status === 'WO' || status === 'H') badgeStyle = 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                    else if (['PL', 'CL', 'SL'].includes(status)) badgeStyle = 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                    else if (['½CL', '½SL', '½PL', '¾CL', '¾SL', '¾PL'].includes(status)) badgeStyle = 'bg-purple-500/30 text-purple-200 font-bold border border-amber-400/80'
                    else if (status === '-') badgeStyle = 'bg-slate-800/30 text-slate-500 font-medium'

                    return (
                      <tr key={d} className="hover:bg-slate-900/50 transition-colors">
                        <td className="py-2 px-3 font-mono text-slate-400">{d}</td>
                        <td className="py-2 px-3">{log?.in_time || '--:--'}</td>
                        <td className="py-2 px-3">{log?.out_time || '--:--'}</td>
                        <td className="py-2 px-3 font-mono">{log?.duration || '0:00'}</td>
                        <td className="py-2 px-3">
                          <span className={`inline-block px-2 py-1 rounded text-xs min-w-[28px] text-center ${badgeStyle}`}>
                            {status === '1/2P' ? '½P' : (status === '3/4P' ? '¾P' : status)}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DailyAttendanceMatrix
