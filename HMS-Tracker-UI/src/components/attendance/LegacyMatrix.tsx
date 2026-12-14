import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { useAttendanceStore } from '../../store/AttendanceStore';
import { resolveAttendanceStatus } from '../../utils/attendanceLogic';
import { resolveDepartmentName } from '../../utils/departmentMaster';
import { getFullMonthDates } from '../../utils/dateUtils';
import { ChevronLeft, ChevronRight, ChevronDown, Calendar as CalendarIcon, Sparkles, ArrowDownToLine, Loader2, CheckCircle2, RotateCcw, FileSpreadsheet, X } from 'lucide-react';
import { useOnScrollLoad } from '../../hooks/useOnScrollLoad';

/**
 * Converts a time string (HH:MM or HH:MM:SS) to total minutes since midnight.
 * Returns -1 for empty, midnight-zero, or invalid strings.
 */
function logTimeToMin(timeStr: string): number {
  if (!timeStr || timeStr === '00:00:00' || timeStr === '00:00') return -1;
  const parts = timeStr.split(':').map(Number);
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return -1;
  return parts[0] * 60 + parts[1];
}

function getStatusTooltip(val: string): string {
  switch (val) {
    case 'P': return 'Present (Full Day)';
    case '1/2P':
    case '½P':
    case 'HD': return 'Half Day Present (0.5 Day)';
    case '3/4P':
    case '¾P': return 'Three-Quarter Day Present (0.75 Day)';
    case 'CL': return 'Casual Leave (Full Day)';
    case '½CL':
    case '1/2CL': return 'Half Day Casual Leave (0.5 CL)';
    case '¾CL':
    case '3/4CL': return 'Three-Quarter Day Casual Leave (0.75 CL)';
    case 'SL': return 'Sick Leave (Full Day)';
    case '½SL':
    case '1/2SL': return 'Half Day Sick Leave (0.5 SL)';
    case '¾SL':
    case '3/4SL': return 'Three-Quarter Day Sick Leave (0.75 SL)';
    case 'PL': return 'Privilege Leave (Full Day)';
    case '½PL':
    case '1/2PL': return 'Half Day Privilege Leave (0.5 PL)';
    case '¾PL':
    case '3/4PL': return 'Three-Quarter Day Privilege Leave (0.75 PL)';
    case 'A': return 'Absent';
    case 'WO': return 'Weekly Off';
    case 'WOA': return 'Weekly Off Absent (Sandwich / Continuous Leave)';
    case 'H': return 'Holiday';
    case '-': return 'Not Recorded / Pre-Joining';
    default: return val;
  }
}

const BADGE_CLASSES: Record<string, string> = {
  'P': 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
  'A': 'bg-red-100 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20',
  '1/2P': 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-500/20 dark:text-yellow-300 dark:border-yellow-500/30',
  '3/4P': 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-500/20 dark:text-orange-400 dark:border-orange-500/30',
  '½P': 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-500/20 dark:text-yellow-300 dark:border-yellow-500/30',
  '¾P': 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-500/20 dark:text-orange-400 dark:border-orange-500/30',
  'HD': 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-500/20 dark:text-yellow-300 dark:border-yellow-500/30',
  'PL': 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20',
  'CL': 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20',
  'SL': 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20',
  'PLD': 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20',
  'CLD': 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20',
  'SLD': 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20',
  '½CL': 'bg-purple-100 text-purple-800 border-amber-400 font-bold dark:bg-purple-500/20 dark:text-purple-300 dark:border-amber-400/80 ring-1 ring-amber-400/40 text-[9.5px]',
  '1/2CL': 'bg-purple-100 text-purple-800 border-amber-400 font-bold dark:bg-purple-500/20 dark:text-purple-300 dark:border-amber-400/80 ring-1 ring-amber-400/40 text-[9.5px]',
  '¾CL': 'bg-purple-100 text-purple-800 border-amber-400 font-bold dark:bg-purple-500/20 dark:text-purple-300 dark:border-amber-400/80 ring-1 ring-amber-400/40 text-[9.5px]',
  '3/4CL': 'bg-purple-100 text-purple-800 border-amber-400 font-bold dark:bg-purple-500/20 dark:text-purple-300 dark:border-amber-400/80 ring-1 ring-amber-400/40 text-[9.5px]',
  '½SL': 'bg-purple-100 text-purple-800 border-amber-400 font-bold dark:bg-purple-500/20 dark:text-purple-300 dark:border-amber-400/80 ring-1 ring-amber-400/40 text-[9.5px]',
  '1/2SL': 'bg-purple-100 text-purple-800 border-amber-400 font-bold dark:bg-purple-500/20 dark:text-purple-300 dark:border-amber-400/80 ring-1 ring-amber-400/40 text-[9.5px]',
  '¾SL': 'bg-purple-100 text-purple-800 border-amber-400 font-bold dark:bg-purple-500/20 dark:text-purple-300 dark:border-amber-400/80 ring-1 ring-amber-400/40 text-[9.5px]',
  '3/4SL': 'bg-purple-100 text-purple-800 border-amber-400 font-bold dark:bg-purple-500/20 dark:text-purple-300 dark:border-amber-400/80 ring-1 ring-amber-400/40 text-[9.5px]',
  '½PL': 'bg-purple-100 text-purple-800 border-amber-400 font-bold dark:bg-purple-500/20 dark:text-purple-300 dark:border-amber-400/80 ring-1 ring-amber-400/40 text-[9.5px]',
  '1/2PL': 'bg-purple-100 text-purple-800 border-amber-400 font-bold dark:bg-purple-500/20 dark:text-purple-300 dark:border-amber-400/80 ring-1 ring-amber-400/40 text-[9.5px]',
  '¾PL': 'bg-purple-100 text-purple-800 border-amber-400 font-bold dark:bg-purple-500/20 dark:text-purple-300 dark:border-amber-400/80 ring-1 ring-amber-400/40 text-[9.5px]',
  '3/4PL': 'bg-purple-100 text-purple-800 border-amber-400 font-bold dark:bg-purple-500/20 dark:text-purple-300 dark:border-amber-400/80 ring-1 ring-amber-400/40 text-[9.5px]',
  '½PLD': 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  '¾PLD': 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  'H': 'bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30',
  'HL': 'bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30',
  'WO': 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800/50 dark:text-slate-400 dark:border-slate-700/50',
  'WOA': 'bg-rose-100 text-rose-800 border-rose-300 font-bold dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-700/60 text-[9.5px]',
  '-': 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800/50 dark:text-slate-400 dark:border-slate-700/50'
};

const BASE_BADGE = "w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold border";
const DEFAULT_BADGE = "bg-slate-50 text-slate-400 border-transparent dark:bg-transparent dark:text-slate-600 dark:border-transparent";

const LEAVE_BUBBLE_CLASSES: Record<string, string> = {
  'PL': 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30 font-bold',
  '½PL': 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30 font-bold',
  'CL': 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30 font-bold',
  '½CL': 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30 font-bold',
  'SL': 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/30 font-bold',
  '½SL': 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/30 font-bold',
};
const DEFAULT_LEAVE_BUBBLE = 'bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/30 font-bold';

interface MatrixRowProps {
  row: any;
  dates: string[];
  summaryMap: Map<string, any>;
  previewMap: Map<string, any>;
  appliedLeavesMap: Map<string, any>;
  showNewBalances: boolean;
  logMap: Map<string, any>;
  dojMap: Map<string, any>;
  lastRecordedDateStr: string | null;
  onRowClick?: (emp: any) => void;
}

function isLeaveOrAbsentVal(v: any): boolean {
  if (!v) return false;
  const s = String(v).trim().toUpperCase();
  return (
    s === 'A' ||
    s === 'ABSENT' ||
    s === 'WOA' ||
    s === 'ALD' ||
    s === 'LOP' ||
    s.includes('CL') ||
    s.includes('PL') ||
    s.includes('SL') ||
    s.includes('LEAVE')
  );
}

const MatrixRow = React.memo(function MatrixRow({
  row,
  dates,
  summaryMap,
  previewMap,
  appliedLeavesMap,
  showNewBalances,
  logMap,
  dojMap,
  lastRecordedDateStr,
  onRowClick
}: MatrixRowProps) {
  // Pre-calculate employee keys once per row for buttery 165Hz frame pacing
  const rawId = String(row.emp_id || '');
  const normId = rawId.replace(/^0+/, '').split('.')[0];
  const nameKey = String(row.emp_name || '').trim().toUpperCase();
  const empDoj = row.doj || dojMap.get(rawId) || dojMap.get(normId) || dojMap.get(nameKey) || null;
  const summary = summaryMap.get(rawId) || summaryMap.get(normId) || summaryMap.get(nameKey);
  const preview = previewMap.get(rawId) || previewMap.get(normId) || previewMap.get(nameKey);

  // Original / Prior balances
  const pl = preview?.old_pl ?? summary?.pl ?? (row.pl_bal ?? (row['PL Remaining'] ?? 0));
  const sl = preview?.old_sl ?? summary?.sl ?? (row.sl_bal ?? (row['SL Remaining'] ?? 0));
  const cl = preview?.old_cl ?? summary?.cl ?? (row.cl_bal ?? (row['CL Remaining'] ?? 0));

  // New balance after leave allotment
  const newPl = preview?.new_pl ?? pl;
  const newSl = preview?.new_sl ?? sl;
  const newCl = preview?.new_cl ?? cl;
  const hasChange = Boolean(preview?.has_change);

  const empCutoff = useMemo(() => {
    let maxD: string | null = null;
    for (const d of dates) {
      if (logMap.has(`${rawId}_${d}`) || logMap.has(`${normId}_${d}`)) {
        if (!maxD || d > maxD) maxD = d;
      }
    }
    return maxD || lastRecordedDateStr;
  }, [dates, logMap, rawId, normId, lastRecordedDateStr]);

  return (
    <tr
      onClick={() => onRowClick && onRowClick(row)}
      className="matrix-row border-b border-slate-100 dark:border-white/5 cursor-pointer group hover:bg-slate-100 dark:hover:bg-white/[0.04] transition-colors duration-150 ease-out"
      style={{ contentVisibility: 'auto', containIntrinsicSize: '0 44px' }}
    >
      <td className="px-4 py-2 sticky left-0 bg-white border-r border-slate-200 dark:bg-[#111726] dark:border-r dark:border-white/10 group-hover:bg-[#f1f5f9] dark:group-hover:bg-[#161d2f] shadow-[3px_0_8px_-2px_rgba(0,0,0,0.06)] dark:shadow-[3px_0_8px_-2px_rgba(0,0,0,0.4)] whitespace-nowrap z-10 min-w-[290px] w-[290px] max-w-[290px] transition-colors duration-150 ease-out">
        <div className="flex flex-col justify-center text-left max-w-[270px]">
          <div className="text-slate-900 dark:text-slate-100 font-bold text-[13px] tracking-wide truncate max-w-[265px]">
            {row.emp_name}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono text-[11px] text-slate-400 dark:text-slate-400">{row.emp_id}</span>
            {row.department && (
              <>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span className="truncate max-w-[150px] dark:text-slate-400">{resolveDepartmentName(row.department)}</span>
              </>
            )}
          </div>
          {/* Old / Current Leave Balance */}
          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tracking-tight mt-0.5 whitespace-nowrap">
            PL: {pl} • SL: {sl} • CL: {cl}
          </div>
          {/* New Leave Balance Directly Under Old Balance - ONLY appears when leaves are applied / previewed */}
          {showNewBalances && preview && (
            <div className={`text-[9.5px] font-mono tracking-tight mt-0.5 whitespace-nowrap flex items-center gap-1.5 ${
              hasChange 
                ? 'text-emerald-600 dark:text-emerald-400 font-medium' 
                : 'text-slate-400/80 dark:text-slate-500'
            }`}>
              <span className={hasChange ? 'font-bold text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-500'}>
                New:
              </span>
              <span className={preview?.pl_deduct > 0 ? 'font-bold text-emerald-600 dark:text-emerald-300' : ''}>
                PL: {newPl}
              </span>
              <span>•</span>
              <span className={preview?.sl_deduct > 0 ? 'font-bold text-purple-600 dark:text-purple-300' : ''}>
                SL: {newSl}
              </span>
              <span>•</span>
              <span className={preview?.cl_deduct > 0 ? 'font-bold text-blue-600 dark:text-blue-300' : ''}>
                CL: {newCl}
              </span>
              {hasChange && (
                <span className="text-[8.5px] px-1 py-0.2 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30 font-sans font-medium shrink-0 ml-0.5">
                  {preview?.pl_deduct > 0 ? `-${preview.pl_deduct} PL ` : ''}
                  {preview?.cl_deduct > 0 ? `-${preview.cl_deduct} CL ` : ''}
                  {preview?.sl_deduct > 0 ? `-${preview.sl_deduct} SL` : ''}
                </span>
              )}
            </div>
          )}
        </div>
      </td>
      {dates.map((d: string) => {
        let val = row[d];
        const log = logMap.get(`${rawId}_${d}`) || logMap.get(`${normId}_${d}`);

        const isSep17or18 = d.endsWith('-09-17') || d.endsWith('-09-18');
        const hasRealData = log && (
          (log.in_time && log.in_time !== '00:00:00') ||
          (log.first_punch && log.first_punch !== '00:00:00') ||
          (log.duration && log.duration !== '00:00' && log.duration !== '0' && log.duration !== 0) ||
          (log.status && !['absent', 'a', 'ald', '-', 'unrecorded'].includes(String(log.status).toLowerCase())) ||
          (log.detailed_status_code && !['a', 'ald', '-', 'unrecorded'].includes(String(log.detailed_status_code).toLowerCase()))
        );

        if (isSep17or18 && !hasRealData) {
          val = '-';
        } else if (!val || val === 'undefined' || val === null) {
          const rawCode = log?.detailed_status_code || log?.status;
          val = resolveAttendanceStatus(rawCode, d, empDoj, log?.duration, empCutoff);
        } else if (empCutoff && d > empCutoff && !log) {
          val = '-';
        }

        if (val === 'Present') val = 'P';
        else if (val === 'Absent') val = 'A';
        else if (val === 'On WeeklyOff') val = 'WO';
        else if (val === 'WOA') val = 'WOA';
        else if (val === '½CL' || val === '1/2CL') val = '½CL';
        else if (val === '¾CL' || val === '3/4CL') val = '¾CL';
        else if (val === '½SL' || val === '1/2SL') val = '½SL';
        else if (val === '¾SL' || val === '3/4SL') val = '¾SL';
        else if (val === '½PL' || val === '1/2PL') val = '½PL';
        else if (val === '¾PL' || val === '3/4PL') val = '¾PL';
        else if (val === '½PLD' || val === '1/2P' || val === 'HD' || val === '0.5P' || val === '½P') val = '1/2P';
        else if (val === '¾PLD' || val === '3/4P' || val === '0.75P' || val === '¾P') val = '3/4P';

        // Continuous Leave / Weekend Sandwich Rule for Sundays
        if (val === 'WO' || val === 'On WeeklyOff') {
          const isSunday = new Date(d + 'T00:00:00Z').getUTCDay() === 0;
          if (isSunday) {
            const dateIdx = dates.indexOf(d);
            let prevAbsent = false;
            let nextAbsent = false;

            // Scan backwards to preceding scheduled working day (skip holidays)
            for (let i = dateIdx - 1; i >= 0; i--) {
              const pDate = dates[i];
              const pLog = logMap.get(`${rawId}_${pDate}`) || logMap.get(`${normId}_${pDate}`);
              const pApplied = appliedLeavesMap.get(`${rawId}_${pDate}`) || appliedLeavesMap.get(`${normId}_${pDate}`);
              const pVal = pApplied ? pApplied.leave_type : (row[pDate] || pLog?.detailed_status_code || pLog?.status);
              if (pVal === 'H' || pVal === 'Holiday' || pVal === 'HL') continue;
              prevAbsent = isLeaveOrAbsentVal(pVal);
              break;
            }

            // Scan forwards to succeeding scheduled working day (skip holidays)
            for (let i = dateIdx + 1; i < dates.length; i++) {
              const nDate = dates[i];
              const nLog = logMap.get(`${rawId}_${nDate}`) || logMap.get(`${normId}_${nDate}`);
              const nApplied = appliedLeavesMap.get(`${rawId}_${nDate}`) || appliedLeavesMap.get(`${normId}_${nDate}`);
              const nVal = nApplied ? nApplied.leave_type : (row[nDate] || nLog?.detailed_status_code || nLog?.status);
              if (nVal === 'H' || nVal === 'Holiday' || nVal === 'HL') continue;
              nextAbsent = isLeaveOrAbsentVal(nVal);
              break;
            }

            if (prevAbsent && nextAbsent) {
              val = 'WOA';
            }
          }
        }

        const displayVal =
          val === '1/2P' ? '½P' :
            val === '3/4P' ? '¾P' :
              val === '1/2CL' ? '½CL' :
                val === '3/4CL' ? '¾CL' :
                  val === '1/2SL' ? '½SL' :
                    val === '3/4SL' ? '¾SL' :
                      val === '1/2PL' ? '½PL' :
                        val === '3/4PL' ? '¾PL' : val;

        // Check for applied / previewed leave on this employee and date
        const appliedLeave =
          appliedLeavesMap.get(`${rawId}_${d}`) ||
          appliedLeavesMap.get(`${normId}_${d}`) ||
          (log?.leave_type ? { leave_type: log.leave_type } : null);

        const hasAppliedLeave = Boolean(appliedLeave && appliedLeave.leave_type);
        const leaveType = appliedLeave?.leave_type || '';

        // If a leave was applied to an absence (or auto-applied in DB as PL/CL/SL), keep primary badge as A
        const isAbsentWithLeave = hasAppliedLeave && (displayVal === 'A' || displayVal === 'PL' || displayVal === 'CL' || displayVal === 'SL');
        const isHalfDayWithLeave = hasAppliedLeave && (displayVal === '½P' || displayVal === '1/2P' || displayVal === 'HD');
        
        const cellPrimaryVal = isAbsentWithLeave ? 'A' : (isHalfDayWithLeave ? '½P' : displayVal);
        const badgeStyle = BADGE_CLASSES[cellPrimaryVal] || BADGE_CLASSES[val] || DEFAULT_BADGE;

        const labelDesc = getStatusTooltip(cellPrimaryVal);
        const firstP = log?.first_punch && log.first_punch !== '00:00:00' ? log.first_punch : (log?.in_time && log.in_time !== '00:00:00' ? log.in_time : null);
        let punchTip = firstP
          ? `${d} • ${labelDesc}\nIn: ${firstP.substring(0, 5)}${log?.out_time ? ` | Out: ${log.out_time.substring(0, 5)}` : ''}${log?.duration ? ` (${log.duration})` : ''}`
          : `${d} • ${labelDesc}`;
        if (hasAppliedLeave) {
          punchTip += `\nApplied Leave: ${leaveType} (HR Verification)`;
        }

        const bubbleClass = LEAVE_BUBBLE_CLASSES[leaveType] || DEFAULT_LEAVE_BUBBLE;

        return (
          <td key={d} className="px-1 py-1 text-center w-[44px] min-w-[44px] max-w-[44px]" title={punchTip}>
            <div className="flex flex-col items-center justify-center gap-0.5">
              <span className={`mx-auto ${BASE_BADGE} ${badgeStyle}`}>
                {cellPrimaryVal}
              </span>
              {hasAppliedLeave && (
                <span
                  className={`inline-flex items-center justify-center px-1.5 py-0.2 rounded-full text-[8.5px] tracking-tight leading-none border shadow-2xs ${bubbleClass}`}
                  title={`Applied Leave: ${leaveType} (HR Verification)`}
                >
                  {leaveType}
                </span>
              )}
            </div>
          </td>
        );
      })}
    </tr>
  );
});

// Module-level cache for available DB months
let globalCachedMonths: string[] = [];

export const LegacyMatrix = React.memo(function LegacyMatrix({ data, onRowClick }: { data?: any[], onRowClick?: (emp: any) => void }) {
  const store = useAttendanceStore();
  const { employees, attendanceLogs, selectedMonth, leaveBalances, setSelectedMonth } = store;
  const [dbMonths, setDbMonths] = useState<string[]>(globalCachedMonths);
  const [isApplyingLeaves, setIsApplyingLeaves] = useState(false);
  const [isExportingSmartOffice, setIsExportingSmartOffice] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showNewBalances, setShowNewBalances] = useState(false);
  const [leavePreviewData, setLeavePreviewData] = useState<any>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [leavesSummary, setLeavesSummary] = useState<{
    applied_count: number;
    employees_affected: number;
    pl_count: number;
    cl_count: number;
    sl_count: number;
  } | null>(null);
  const [notificationMsg, setNotificationMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Fetch monthly leave preview & current application status
  const fetchPreviewData = useCallback(async (month: string) => {
    setIsLoadingPreview(true);
    try {
      const res = await fetch(`/api/leave-application-preview?month=${month}`);
      if (res.ok) {
        const d = await res.json();
        if (d && d.success) {
          setLeavePreviewData(d);
          if (d.is_already_applied) {
            setLeavesSummary(d);
            setShowNewBalances(true);
          } else {
            setLeavesSummary(null);
            setShowNewBalances(false);
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch leave preview', err);
    } finally {
      setIsLoadingPreview(false);
    }
  }, []);

  useEffect(() => {
    if (selectedMonth) {
      fetchPreviewData(selectedMonth);
    }
  }, [selectedMonth, fetchPreviewData]);

  // Build lookup map for leave preview data (old vs new balances)
  const previewMap = useMemo(() => {
    const map = new Map<string, any>();
    if (!leavePreviewData || !leavePreviewData.balances) return map;
    Object.entries(leavePreviewData.balances).forEach(([code, bal]: [string, any]) => {
      const rawCode = String(code);
      const normCode = rawCode.replace(/^0+/, '').split('.')[0];
      map.set(rawCode, bal);
      if (normCode) map.set(normCode, bal);
      if (bal.emp_name) map.set(String(bal.emp_name).trim().toUpperCase(), bal);
    });
    return map;
  }, [leavePreviewData]);

  // Build lookup map for individual applied/previewed leaves: `${empCode}_${date}` -> record
  const appliedLeavesMap = useMemo(() => {
    const map = new Map<string, any>();
    if (!leavePreviewData || !Array.isArray(leavePreviewData.records)) return map;
    leavePreviewData.records.forEach((rec: any) => {
      const rawCode = String(rec.emp_code || rec.emp_id || '').trim();
      const normCode = rawCode.replace(/^0+/, '').split('.')[0];
      const d = String(rec.date || '').trim();
      if (rawCode && d) {
        map.set(`${rawCode}_${d}`, rec);
      }
      if (normCode && d) {
        map.set(`${normCode}_${d}`, rec);
      }
    });
    return map;
  }, [leavePreviewData]);

  // Trigger Review Modal & show new balances
  const handleApplyLeavesClick = () => {
    setShowNewBalances(true);
    setShowReviewModal(true);
  };

  // Confirm and commit leaves to database
  const confirmApplyLeaves = async () => {
    setIsApplyingLeaves(true);
    setNotificationMsg(null);
    try {
      const res = await fetch('/api/apply-leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month: selectedMonth, order: ['CL', 'PL', 'SL'], save: true })
      });
      const data = await res.json();
      if (data.success) {
        setLeavesSummary(data);
        setShowNewBalances(true);
        setShowReviewModal(false);
        setNotificationMsg({
          type: 'success',
          text: `Applied ${data.applied_count} leaves across ${data.employees_affected} employees (CL: ${data.cl_count}, PL: ${data.pl_count}, SL: ${data.sl_count})`
        });

        // Trigger matrix logs refetch
        const attRes = await fetch(`/api/attendance?month=${selectedMonth}`);
        if (attRes.ok) {
          const attData = await attRes.json();
          if (attData.attendanceLogs) {
            store.setGlobalData({ attendanceLogs: attData.attendanceLogs });
          }
        }
        // Refetch leave balances
        const lbRes = await fetch('/api/leave-balances');
        if (lbRes.ok) {
          const lbData = await lbRes.json();
          if (lbData.leaveBalances) {
            store.setGlobalData({ leaveBalances: lbData.leaveBalances });
          }
        }
        // Refresh preview state to reflect saved status
        fetchPreviewData(selectedMonth);
      } else {
        setNotificationMsg({ type: 'error', text: data.error || 'Failed to apply leaves' });
      }
    } catch (err: any) {
      setNotificationMsg({ type: 'error', text: err.message || 'Error communicating with server' });
    } finally {
      setIsApplyingLeaves(false);
    }
  };

  // Reset auto-applied leaves for the month
  const handleResetLeaves = async () => {
    if (!window.confirm(`Reset auto-applied leaves for ${selectedMonth} and restore balances?`)) return;
    setIsApplyingLeaves(true);
    try {
      const res = await fetch('/api/reset-leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month: selectedMonth })
      });
      const data = await res.json();
      if (data.success) {
        setLeavesSummary(null);
        setShowNewBalances(false);
        setNotificationMsg({ type: 'success', text: `Reverted ${data.reverted_count} leaves for ${selectedMonth}` });
        const attRes = await fetch(`/api/attendance?month=${selectedMonth}`);
        if (attRes.ok) {
          const attData = await attRes.json();
          if (attData.attendanceLogs) {
            store.setGlobalData({ attendanceLogs: attData.attendanceLogs });
          }
        }
        const lbRes = await fetch('/api/leave-balances');
        if (lbRes.ok) {
          const lbData = await lbRes.json();
          if (lbData.leaveBalances) {
            store.setGlobalData({ leaveBalances: lbData.leaveBalances });
          }
        }
        fetchPreviewData(selectedMonth);
      }
    } catch (err: any) {
      setNotificationMsg({ type: 'error', text: err.message });
    } finally {
      setIsApplyingLeaves(false);
    }
  };

  // Export Smart Office input file (matching 01_SMART OFFICE ENTRIES.xlsx schema)
  const handleExportSmartOffice = async () => {
    setIsExportingSmartOffice(true);
    try {
      const url = `/api/export-upload-template?month=${selectedMonth}&format=xlsx`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to download Smart Office export');
      const blob = await res.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `01_SMART_OFFICE_ENTRIES_${selectedMonth.replace('-', '_')}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
    } catch (err: any) {
      setNotificationMsg({ type: 'error', text: err.message || 'Export error' });
    } finally {
      setIsExportingSmartOffice(false);
    }
  };

  useEffect(() => {
    if (globalCachedMonths.length > 0) return;
    fetch('/api/months')
      .then(res => res.ok ? res.json() : null)
      .then(d => {
        if (d && d.success && Array.isArray(d.months)) {
          const stringMonths = d.months.map((item: any) => typeof item === 'object' && item?.month ? String(item.month) : String(item));
          globalCachedMonths = stringMonths;
          setDbMonths(stringMonths);
        }
      })
      .catch(() => { });
  }, []);

  const traverseMonth = useCallback((dir: 1 | -1) => {
    if (dbMonths && dbMonths.length > 0) {
      const idx = dbMonths.indexOf(selectedMonth);
      if (idx !== -1) {
        const nextIdx = idx + dir;
        if (nextIdx >= 0 && nextIdx < dbMonths.length) {
          setSelectedMonth(dbMonths[nextIdx]);
          return;
        }
      }
    }
    const [y, m] = selectedMonth.split('-').map(Number);
    const d = new Date(y, m - 1 + dir, 1);
    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }, [dbMonths, selectedMonth, setSelectedMonth]);

  const availableMonths = useMemo(() => {
    if (dbMonths && dbMonths.length > 0) {
      return dbMonths.map(String).sort();
    }
    const months = new Set<string>();
    if (selectedMonth) months.add(String(selectedMonth));

    if (attendanceLogs && attendanceLogs.length > 0) {
      attendanceLogs.forEach((l: any) => {
        const d = String(l.date || '');
        if (d.length >= 7) {
          months.add(d.substring(0, 7));
        }
      });
    }

    const years = new Set<number>();
    months.forEach((m) => {
      const y = parseInt(String(m).split('-')[0], 10);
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

    return Array.from(months).map(String).sort();
  }, [dbMonths, attendanceLogs, selectedMonth]);

  const formatMonthLabel = (yyyyMm: any) => {
    if (!yyyyMm || typeof yyyyMm !== 'string' || !yyyyMm.includes('-')) return String(yyyyMm || '');
    const [y, m] = yyyyMm.split('-');
    const date = new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
    return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };

  const filteredEmployees = useMemo(() => {
    const list = data || employees || [];
    return list.filter((e: any) => (e.status || 'Working') === 'Working');
  }, [data, employees]);

  const {
    visibleItems: visibleEmployees,
    hasMore,
    loadedCount,
    totalCount,
    containerRef,
    sentinelRef,
    handleScroll
  } = useOnScrollLoad(filteredEmployees, {
    initialLimit: 35,
    batchSize: 25,
    thresholdPx: 300,
    resetDeps: [selectedMonth]
  });

  const dates = useMemo(() => getFullMonthDates(selectedMonth), [selectedMonth]);

  const datesHeader = useMemo(() => {
    return dates.map((d: string) => ({
      date: d,
      dayNum: parseInt(d.split('-')[2], 10),
      weekday: new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })[0]
    }));
  }, [dates]);

  const lastRecordedDateStr = useMemo(() => {
    if (!attendanceLogs || attendanceLogs.length === 0) return null;
    let max = attendanceLogs[0].date;
    for (let i = 1; i < attendanceLogs.length; i++) {
      if (attendanceLogs[i].date > max) max = attendanceLogs[i].date;
    }
    return max;
  }, [attendanceLogs]);

  // Pre-index logs — consolidate multiple punches per employee per day
  const logMap = useMemo(() => {
    const raw = new Map<string, any[]>();
    attendanceLogs.forEach(l => {
      if (l.date && l.date.startsWith(selectedMonth)) {
        const key = `${String(l.emp_id)}_${l.date}`;
        if (!raw.has(key)) raw.set(key, []);
        raw.get(key)!.push(l);
      }
    });

    const map = new Map<string, any>();
    raw.forEach((entries, key) => {
      if (entries.length === 1) {
        map.set(key, entries[0]);
        return;
      }

      entries.sort((a, b) => {
        const tA = logTimeToMin(a.in_time);
        const tB = logTimeToMin(b.in_time);
        return tA - tB;
      });

      const first = entries[0];
      const last = entries[entries.length - 1];

      const inMin = logTimeToMin(first.in_time);
      const outMin = logTimeToMin(last.out_time || last.in_time);
      let durationStr = first.duration || '';
      if (inMin >= 0 && outMin > inMin) {
        const h = Math.floor((outMin - inMin) / 60);
        const m = Math.round((outMin - inMin) % 60);
        durationStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      }

      map.set(key, {
        ...first,
        in_time: first.in_time,
        out_time: last.out_time || last.in_time,
        duration: durationStr,
        detailed_status_code: last.detailed_status_code || first.detailed_status_code,
        status: last.status || first.status,
        punch_count: entries.length
      });
    });

    return map;
  }, [attendanceLogs, selectedMonth]);

  // Build summary for leaves from database leave balances table
  const summaryMap = useMemo(() => {
    const map = new Map<string, any>();
    (leaveBalances || []).forEach((lb: any) => {
      const id = String(lb.emp_id || lb.employeeId || lb.db_id || '');
      const norm = id.replace(/^0+/, '').split('.')[0];
      const bal = {
        pl: lb.pl ?? (lb.pl_bal ?? (lb.plTotal ?? 0)),
        cl: lb.cl ?? (lb.cl_bal ?? (lb.clTotal ?? 0)),
        sl: lb.sl ?? (lb.sl_bal ?? (lb.slTotal ?? 0))
      };
      if (id) map.set(id, bal);
      if (norm) map.set(norm, bal);
      if (lb.emp_name) map.set(String(lb.emp_name).trim().toUpperCase(), bal);
    });
    return map;
  }, [leaveBalances]);

  // Pre-index DOJ for all employees
  const dojMap = useMemo(() => {
    const map = new Map<string, any>();
    (employees || []).forEach((e: any) => {
      const rawId = String(e.emp_id || '');
      const normId = rawId.replace(/^0+/, '').split('.')[0];
      const dojVal = e.doj || null;
      if (dojVal) {
        if (rawId) map.set(rawId, dojVal);
        if (normId) map.set(normId, dojVal);
        if (e.emp_code) map.set(String(e.emp_code), dojVal);
        if (e.emp_name) map.set(String(e.emp_name).trim().toUpperCase(), dojVal);
      }
    });
    return map;
  }, [employees]);

  return (
    <div className="bg-white dark:bg-[#111726] rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-sm dark:shadow-2xl dark:shadow-black/60 overflow-hidden transition-colors duration-200 vrr-surface">
      <div className="px-5 py-3 border-b border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111726] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-theme-accent" />
            Attendance Record
          </h2>
          {totalCount > 0 && (
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/10 px-2 py-0.5 rounded-full border border-slate-200/80 dark:border-white/10">
              {loadedCount < totalCount ? `${loadedCount} / ${totalCount} employees` : `${totalCount} employees`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* 1. APPLY LEAVES / REVIEW BUTTON */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleApplyLeavesClick}
              disabled={isApplyingLeaves}
              title={`Preview and apply available employee leaves (CL → PL → SL) against absences for ${formatMonthLabel(selectedMonth)}`}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-xs hover:shadow-sm active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                leavePreviewData?.is_already_applied
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                  : 'bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300'
              }`}
            >
              {isApplyingLeaves ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />
              ) : leavePreviewData?.is_already_applied ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              )}
              <span>
                {isApplyingLeaves
                  ? 'Applying...'
                  : leavePreviewData?.is_already_applied
                    ? `Leaves Applied (${leavePreviewData.applied_count})`
                    : `Apply Leaves${leavePreviewData?.applied_count ? ` (${leavePreviewData.applied_count})` : ''}`}
              </span>
            </button>

            {/* Revert auto-applied leaves button if leaves are applied in DB */}
            {leavePreviewData?.is_already_applied && (
              <button
                type="button"
                onClick={handleResetLeaves}
                title="Reset auto-applied leaves and restore previous balances"
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 border border-slate-200 dark:border-white/10 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Hide preview button when in uncommitted preview mode */}
            {showNewBalances && !leavePreviewData?.is_already_applied && (
              <button
                type="button"
                onClick={() => setShowNewBalances(false)}
                title="Hide new balance preview"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 text-xs font-medium border border-slate-200 dark:border-white/10 transition-colors cursor-pointer"
              >
                <span>Hide New Balances</span>
                <X className="w-3.5 h-3.5 text-slate-400" />
              </button>
            )}
          </div>

          {/* 2. EXPORT SMART OFFICE INPUT BUTTON */}
          <button
            type="button"
            onClick={handleExportSmartOffice}
            disabled={isExportingSmartOffice}
            title={`Export Smart Office Input format (01 Leave Entry schema) for ${formatMonthLabel(selectedMonth)}`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold shadow-xs hover:shadow-sm active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isExportingSmartOffice ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-500" />
            ) : (
              <ArrowDownToLine className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            )}
            <span>{isExportingSmartOffice ? 'Exporting...' : 'Export Smart Office Input'}</span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-400/30">
              .XLSX
            </span>
          </button>

          {/* Today / Month Dropdown */}
          <div className="relative flex items-center bg-white dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-xl px-2.5 py-1">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="appearance-none bg-transparent hover:bg-black/5 dark:hover:bg-white/5 text-slate-800 dark:text-slate-200 font-medium text-xs pr-6 py-0.5 rounded-lg outline-none cursor-pointer border-none transition-colors duration-200 ease-out"
            >
              {availableMonths.map((m) => (
                <option key={m} value={m} className="bg-white dark:bg-[#161d2f] text-slate-800 dark:text-slate-200">
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2" />
          </div>

          {/* Month Chevron Controls */}
          <div className="flex items-center gap-1 bg-white dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-xl p-0.5">
            <button
              onClick={() => traverseMonth(-1)}
              title="Previous Month"
              className="p-1.5 hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 hover:text-slate-900 dark:hover:text-white rounded-lg text-slate-500 dark:text-slate-400 transition-all duration-150 ease-out"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => traverseMonth(1)}
              title="Next Month"
              className="p-1.5 hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 hover:text-slate-900 dark:hover:text-white rounded-lg text-slate-500 dark:text-slate-400 transition-all duration-150 ease-out"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Action Notification Banner */}
      {notificationMsg && (
        <div className={`px-5 py-2 text-xs flex items-center justify-between border-b ${
          notificationMsg.type === 'success' 
            ? 'bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/40' 
            : 'bg-rose-50/80 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/40'
        }`}>
          <div className="flex items-center gap-2">
            {notificationMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : null}
            <span>{notificationMsg.text}</span>
          </div>
          <button 
            onClick={() => setNotificationMsg(null)}
            className="text-[11px] font-bold opacity-60 hover:opacity-100 cursor-pointer ml-3"
          >
            ✕
          </button>
        </div>
      )}

      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="overflow-x-auto relative w-full h-[600px] overflow-y-auto matrix-table-container smooth-scroll-container"
      >
        <table className="w-full text-[12px] border-collapse table-fixed">
          <colgroup>
            <col className="w-[290px] min-w-[290px] max-w-[290px]" />
            {dates.map((d: string) => (
              <col key={d} className="w-[44px] min-w-[44px] max-w-[44px]" />
            ))}
          </colgroup>
          <thead className="sticky top-0 bg-slate-50 text-slate-600 dark:bg-[#161d2f] dark:text-slate-300 z-20 border-b border-slate-200/80 dark:border-white/10">
            <tr className="bg-slate-50 text-slate-600 dark:bg-[#161d2f] dark:text-slate-300">
              <th className="text-left px-4 py-3.5 font-semibold text-slate-700 dark:text-slate-200 sticky left-0 bg-white border-r border-slate-200 dark:bg-[#161d2f] dark:border-r dark:border-white/10 shadow-[3px_0_8px_-2px_rgba(0,0,0,0.06)] dark:shadow-[3px_0_8px_-2px_rgba(0,0,0,0.4)] z-30 min-w-[290px] w-[290px] max-w-[290px] uppercase text-[11px] tracking-wider">
                EMPLOYEE
              </th>
              {datesHeader.map((h) => (
                <th key={h.date} className="text-center px-1 py-3 font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap w-[44px] min-w-[44px] max-w-[44px]">
                  <div className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-200">{h.dayNum}</div>
                  <div className="text-[10px] text-slate-400 dark:text-slate-400 uppercase">{h.weekday}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="dark:bg-[#111726]">
            {visibleEmployees.map((row: any, i: number) => (
              <MatrixRow
                key={row.emp_id || i}
                row={row}
                dates={dates}
                summaryMap={summaryMap}
                previewMap={previewMap}
                appliedLeavesMap={appliedLeavesMap}
                showNewBalances={showNewBalances}
                logMap={logMap}
                dojMap={dojMap}
                lastRecordedDateStr={lastRecordedDateStr}
                onRowClick={onRowClick}
              />
            ))}
            {hasMore && (
              <tr ref={sentinelRef}>
                <td
                  colSpan={dates.length + 1}
                  className="py-3.5 text-center text-xs text-slate-400 dark:text-slate-400 bg-slate-50/50 dark:bg-[#111726]"
                >
                  <span className="inline-flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-theme-accent animate-pulse"></span>
                    Loading more on scroll ({loadedCount} of {totalCount})...
                  </span>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Leave Allotment Review & Preview Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#111726] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl max-w-2xl w-full p-6 text-left relative flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl ${
                  leavePreviewData?.is_already_applied 
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400' 
                    : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400'
                }`}>
                  {leavePreviewData?.is_already_applied ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Sparkles className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    {leavePreviewData?.is_already_applied ? 'Monthly Leaves Applied' : 'Review Leave Allotment Preview'}
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                      leavePreviewData?.is_already_applied
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                    }`}>
                      {leavePreviewData?.is_already_applied ? 'Applied to DB' : 'Preview Only • DB Untouched'}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {formatMonthLabel(selectedMonth)} • Double-check balances and Smart Office export before committing
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Rules reminder */}
            <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 text-xs text-slate-600 dark:text-slate-300">
              <div className="font-semibold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                <span>📋 Allotment Rules in Effect</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px] mt-1.5">
                <div className="p-2 rounded-lg bg-white dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/5">
                  <span className="font-bold text-blue-600 dark:text-blue-400">Casual Leave (CL):</span> Max 3 days/month. Applied first.
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/5">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">Privilege Leave (PL):</span> ≤10 bal: max 5 days; &gt;10 bal: max 50%.
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/5">
                  <span className="font-bold text-purple-600 dark:text-purple-400">Sick Leave (SL):</span> Strictly medical only (max 3 days).
                </div>
              </div>
            </div>

            {/* Metrics Breakdown */}
            <div className="grid grid-cols-4 gap-2.5 mt-4">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/5 text-center">
                <div className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">Leaves To Apply</div>
                <div className="text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400 mt-0.5">
                  {leavePreviewData?.applied_count ?? 0}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">total absences</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/5 text-center">
                <div className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">Employees</div>
                <div className="text-xl font-bold font-mono text-slate-800 dark:text-slate-200 mt-0.5">
                  {leavePreviewData?.employees_affected ?? 0}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">affected</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/5 text-center">
                <div className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">Casual (CL)</div>
                <div className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400 mt-0.5">
                  {leavePreviewData?.cl_count ?? 0}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">days</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/5 text-center">
                <div className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">Privilege (PL)</div>
                <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {leavePreviewData?.pl_count ?? 0}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">days</div>
              </div>
            </div>

            {/* Note about New Balance in Matrix */}
            <div className="mt-4 p-3 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/60 dark:border-indigo-800/40 text-xs text-indigo-900 dark:text-indigo-200">
              💡 <strong>Verification Tip:</strong> In the matrix table behind this dialog, each employee's <strong>New Leave Balance</strong> is rendered directly beneath their <strong>Old Leave Balance</strong>. You can close this modal at any time to review and inspect every employee.
            </div>

            {/* Footer Actions */}
            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleExportSmartOffice}
                disabled={isExportingSmartOffice}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold shadow-xs hover:shadow-sm active:scale-95 transition-all cursor-pointer disabled:opacity-50"
              >
                {isExportingSmartOffice ? (
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-500" />
                ) : (
                  <ArrowDownToLine className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                )}
                <span>Export Smart Office Format (.xlsx)</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="px-3.5 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 text-xs font-medium transition-colors cursor-pointer"
                >
                  Close & Inspect Matrix
                </button>

                {leavePreviewData?.is_already_applied ? (
                  <button
                    type="button"
                    onClick={() => {
                      setShowReviewModal(false);
                      handleResetLeaves();
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold active:scale-95 transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Revert Leaves</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={confirmApplyLeaves}
                    disabled={isApplyingLeaves}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-theme-accent hover:brightness-110 text-white text-xs font-semibold shadow-sm hover:shadow active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isApplyingLeaves ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    <span>Confirm & Apply to Database</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
