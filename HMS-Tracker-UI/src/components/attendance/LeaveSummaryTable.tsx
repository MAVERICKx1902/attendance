import React, { useMemo } from 'react'
import { Search, SlidersHorizontal, Download, Plus, FileSpreadsheet, RefreshCw } from 'lucide-react'
import { resolveDepartmentName, formatDepartmentLabel } from '../../utils/departmentMaster'
import { useOnScrollLoad } from '../../hooks/useOnScrollLoad'
import { LiquidMetalButton } from '../shared/LiquidMetalButton'
import { MonthNavigator } from '../shared/MonthNavigator'

interface LeaveSummaryRowProps {
  emp: any;
  onSelectEmployee?: (emp: any) => void;
}

const LeaveSummaryRow = React.memo(function LeaveSummaryRow({ emp, onSelectEmployee }: LeaveSummaryRowProps) {
  return (
    <tr
      className="hover:bg-slate-100/70 dark:hover:bg-white/[0.04] transition-colors duration-150 group cursor-pointer"
      style={{ contentVisibility: 'auto', containIntrinsicSize: '0 48px' }}
      onClick={() => onSelectEmployee && onSelectEmployee(emp)}
    >
      <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 group-hover:text-theme-accent transition-colors">
        {emp.emp_id}
      </td>
      <td className="py-3 px-4 font-medium text-slate-900 dark:text-white group-hover:text-theme-accent transition-colors">
        {emp.emp_name}
      </td>
      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{resolveDepartmentName(emp.department || 'N/A')}</td>
      <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-mono">{emp.doj || '-'}</td>
      <td className="py-3 px-4 text-center font-bold text-emerald-600 dark:text-emerald-400">{emp.present_days || 0}</td>
      <td className="py-3 px-4 text-center font-semibold text-blue-600 dark:text-blue-400">{emp.pl_used || 0}</td>
      <td className="py-3 px-4 text-center font-semibold text-purple-600 dark:text-purple-400">{emp.cl_used || 0}</td>
      <td className="py-3 px-4 text-center font-semibold text-amber-600 dark:text-amber-400">{emp.sl_used || 0}</td>
      <td className="py-3 px-4 text-center font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/20">{emp.lop || 0}</td>
      <td className="py-3 px-4 text-center font-black text-cyan-600 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/20 text-sm">
        {emp.total_pay_days || 0}
      </td>
      <td className="py-3 px-4 text-center text-slate-600 dark:text-slate-300 font-mono">{emp.pl_bal ?? emp.pl ?? 0}</td>
      <td className="py-3 px-4 text-center text-slate-600 dark:text-slate-300 font-mono">{emp.cl_bal ?? emp.cl ?? 0}</td>
      <td className="py-3 px-4 text-center text-slate-600 dark:text-slate-300 font-mono">{emp.sl_bal ?? emp.sl ?? 0}</td>
    </tr>
  );
});

export default function LeaveSummaryTable({
  leaveSummary = [],
  searchTerm = '',
  setSearchTerm,
  selectedDepartment = '',
  setSelectedDepartment,
  departments,
  exportToExcel,
  onOpenLeaveModal,
  onSelectEmployee,
  userRole,
  isMonthLoading = false
}: any) {
  const filteredSummary = useMemo(() => {
    if (!Array.isArray(leaveSummary)) return [];
    const term = searchTerm.toLowerCase().trim();
    return leaveSummary.filter((emp: any) => {
      const matchesSearch = !term || 
        (emp.emp_name && String(emp.emp_name).toLowerCase().includes(term)) ||
        (emp.emp_id && String(emp.emp_id).toLowerCase().includes(term));
      const matchesDept = !selectedDepartment || 
        emp.department === selectedDepartment || 
        resolveDepartmentName(emp.department) === resolveDepartmentName(selectedDepartment);
      return matchesSearch && matchesDept;
    });
  }, [leaveSummary, searchTerm, selectedDepartment]);

  const {
    visibleItems: visibleSummary,
    hasMore,
    loadedCount,
    totalCount,
    containerRef,
    sentinelRef,
    handleScroll
  } = useOnScrollLoad(filteredSummary, {
    initialLimit: 50,
    batchSize: 40,
    thresholdPx: 300,
    resetDeps: [searchTerm, selectedDepartment]
  });

  const isReadOnly = userRole === 'Employee' || userRole === 'Viewer';

  return (
    <div className="bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-white/10 rounded-2xl p-6 shadow-sm dark:shadow-2xl dark:shadow-black/60 space-y-6 vrr-surface transition-colors duration-200">
      {/* Table Header & Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200/80 dark:border-white/10 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-theme-accent" />
            Employee Leave & Pay Days Summary
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Calculated according to company policy: Paid Leave (PL) → Casual Leave (CL) → Sick Leave (SL) auto-deduction.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Month Selector */}
          <div className="flex items-center gap-2">
            <MonthNavigator />
            {isMonthLoading && (
              <span className="flex items-center gap-1 text-[11px] text-blue-500 font-medium animate-pulse">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              </span>
            )}
          </div>

          {/* Search */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search employee..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-slate-200 text-xs rounded-xl pl-9 pr-4 py-2 focus:outline-none focus:border-theme-accent transition-colors duration-150"
            />
          </div>

          {/* Department Filter */}
          {departments && departments.length > 0 && (
            <div className="relative">
              <SlidersHorizontal className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-slate-200 text-xs rounded-xl pl-8 pr-4 py-2 focus:outline-none focus:border-theme-accent appearance-none cursor-pointer transition-colors duration-150"
              >
                <option value="" className="bg-white dark:bg-[#161d2f] text-slate-800 dark:text-slate-200">All Departments</option>
                {departments.map((dept: any) => (
                  <option key={dept} value={dept} className="bg-white dark:bg-[#161d2f] text-slate-800 dark:text-slate-200">{formatDepartmentLabel(dept)}</option>
                ))}
              </select>
            </div>
          )}

          {/* Export Button */}
          <LiquidMetalButton
            onClick={exportToExcel}
            theme="emerald"
            height={38}
            icon={<Download className="w-3.5 h-3.5 text-emerald-400" />}
          >
            Export XLSX
          </LiquidMetalButton>

          {/* Apply Manual Leave Button */}
          {!isReadOnly && onOpenLeaveModal && (
            <LiquidMetalButton
              onClick={onOpenLeaveModal}
              height={38}
              icon={<Plus className="w-3.5 h-3.5 text-blue-400" />}
            >
              Apply Leave
            </LiquidMetalButton>
          )}
        </div>
      </div>

      {/* Summary Table */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="overflow-x-auto max-h-[65vh] overflow-y-auto rounded-xl border border-slate-200/80 dark:border-white/10 smooth-scroll-container"
      >
        <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300 border-collapse">
          <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-[#161d2f] backdrop-blur text-slate-600 dark:text-slate-400 uppercase tracking-wider text-[10px] font-semibold border-b border-slate-200/80 dark:border-white/10">
            <tr>
              <th className="py-3 px-4">Emp ID</th>
              <th className="py-3 px-4">Employee Name</th>
              <th className="py-3 px-4">Department</th>
              <th className="py-3 px-4">DOJ</th>
              <th className="py-3 px-4 text-center text-emerald-400">Present</th>
              <th className="py-3 px-4 text-center text-blue-400">Paid Leave (PL)</th>
              <th className="py-3 px-4 text-center text-purple-400">Casual Leave (CL)</th>
              <th className="py-3 px-4 text-center text-amber-400">Sick Leave (SL)</th>
              <th className="py-3 px-4 text-center text-rose-400 font-bold">LOP</th>
              <th className="py-3 px-4 text-center text-cyan-400 font-bold">Total Pay Days</th>
              <th className="py-3 px-4 text-center">Bal PL</th>
              <th className="py-3 px-4 text-center">Bal CL</th>
              <th className="py-3 px-4 text-center">Bal SL</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50 bg-slate-900/30">
            {filteredSummary.length === 0 ? (
              <tr>
                <td colSpan={13} className="text-center py-8 text-slate-500 italic">
                  No employee summary data available.
                </td>
              </tr>
            ) : (
              <>
                {visibleSummary.map((emp: any, idx: number) => (
                  <LeaveSummaryRow
                    key={emp.emp_id || idx}
                    emp={emp}
                    onSelectEmployee={onSelectEmployee}
                  />
                ))}
                {hasMore && (
                  <tr ref={sentinelRef as any}>
                    <td
                      colSpan={13}
                      className="py-3 text-center text-xs text-slate-400 bg-slate-900/60"
                    >
                      <span className="inline-flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
                        Loading more records on scroll ({loadedCount} of {totalCount})...
                      </span>
                    </td>
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
