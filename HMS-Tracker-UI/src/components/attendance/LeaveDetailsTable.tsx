import React from 'react';
import { ClipboardList } from 'lucide-react';
import { useOnScrollLoad } from '../../hooks/useOnScrollLoad';

interface LeaveDetailsTableProps {
  leaveDetails: any[];
  summaryList?: any[];
  onSelectEmployee?: (emp: any) => void;
}

export function LeaveDetailsTable({
  leaveDetails = [],
  summaryList = [],
  onSelectEmployee
}: LeaveDetailsTableProps) {
  const {
    visibleItems: visibleRecords,
    hasMore,
    loadedCount,
    totalCount,
    containerRef,
    sentinelRef,
    handleScroll
  } = useOnScrollLoad(leaveDetails, {
    initialLimit: 50,
    batchSize: 40,
    thresholdPx: 300,
    resetDeps: []
  });

  return (
    <div className="bg-white dark:bg-[#111726] rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-sm overflow-hidden transition-colors duration-200">
      <div className="p-4 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-theme-accent" />
          Leave Details & Absence Records
          {totalCount > 0 && (
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/10 px-2 py-0.5 rounded-full border border-slate-200/80 dark:border-white/10">
              {loadedCount < totalCount ? `${loadedCount} / ${totalCount} records` : `${totalCount} records`}
            </span>
          )}
        </h3>
      </div>
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="overflow-x-auto max-h-[600px] overflow-y-auto smooth-scroll-container"
      >
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-[#161d2f] border-b border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-400">
            <tr>
              <th className="py-3 px-4">Emp ID</th>
              <th className="py-3 px-4">Employee Name</th>
              <th className="py-3 px-4">Department</th>
              <th className="py-3 px-4 text-center">Leave Value</th>
              <th className="py-3 px-4 text-center">Leave Type</th>
              <th className="py-3 px-4 text-center">Start Date</th>
              <th className="py-3 px-4 text-center">End Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-300">
            {visibleRecords.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-8 text-slate-500">
                  No leave records registered for this filter.
                </td>
              </tr>
            ) : (
              <>
                {visibleRecords.map((rec: any, idx: number) => (
                  <tr
                    key={idx}
                    onClick={() => {
                      if (!onSelectEmployee) return;
                      const emp = summaryList.find(
                        (s: any) =>
                          String(s.emp_id) === String(rec['emp id']) ||
                          s.emp_name === rec['emplname']
                      );
                      if (emp) onSelectEmployee(emp);
                    }}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-4 font-mono font-semibold">{rec['emp id']}</td>
                    <td className="py-2.5 px-4 font-medium">{rec['emplname']}</td>
                    <td className="py-2.5 px-4 text-slate-500">{rec['department'] || '-'}</td>
                    <td className="py-2.5 px-4 text-center font-mono font-bold text-amber-600">{rec['leave value']}</td>
                    <td className="py-2.5 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                        {rec['leave type']}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono text-slate-500">{rec['start date']}</td>
                    <td className="py-2.5 px-4 text-center font-mono text-slate-500">{rec['end date']}</td>
                  </tr>
                ))}
                {hasMore && (
                  <tr ref={sentinelRef}>
                    <td colSpan={7} className="py-3 text-center text-xs text-slate-400 bg-slate-50/50 dark:bg-slate-900/50">
                      <span className="inline-flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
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
  );
}

export default LeaveDetailsTable;
