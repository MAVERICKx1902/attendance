import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { useAttendanceStore } from '../../store/AttendanceStore';

export function MonthNavigator() {
  const store = useAttendanceStore();

  const availableMonths = useMemo(() => {
    if (store.availableMonths && store.availableMonths.length > 0) {
      return store.availableMonths;
    }
    const months = new Set<string>();
    if (store.attendanceLogs && store.attendanceLogs.length > 0) {
      store.attendanceLogs.forEach(l => {
        if (l.date && l.date.length >= 7) {
          months.add(l.date.substring(0, 7)); // YYYY-MM
        }
      }); 
    }
    if (months.size > 0) {
      return Array.from(months).sort();
    }
    return [
      '2026-01', '2026-02', '2026-03', '2026-04',
      '2026-05', '2026-06', '2026-07', '2026-08',
      '2026-09', '2026-10', '2026-11', '2026-12'
    ];
  }, [store.availableMonths, store.attendanceLogs, store.selectedMonth]);

  const currentIndex = availableMonths.indexOf(store.selectedMonth);

  const handlePrev = () => {
    if (currentIndex > 0) {
      store.setSelectedMonth(availableMonths[currentIndex - 1]);
    } else if (currentIndex === -1 && availableMonths.length > 0) {
      store.setSelectedMonth(availableMonths[0]);
    }
  };

  const handleNext = () => {
    if (currentIndex >= 0 && currentIndex < availableMonths.length - 1) {
      store.setSelectedMonth(availableMonths[currentIndex + 1]);
    } else if (currentIndex === -1 && availableMonths.length > 0) {
      store.setSelectedMonth(availableMonths[availableMonths.length - 1]);
    }
  };

  const formatMonthLabel = (yyyyMm: string) => {
    if (!yyyyMm || !yyyyMm.includes('-')) return yyyyMm;
    const [y, m] = yyyyMm.split('-');
    const date = new Date(parseInt(y), parseInt(m) - 1, 1);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const canGoPrev = currentIndex > 0;
  const canGoNext = currentIndex >= 0 && currentIndex < availableMonths.length - 1;

  return (
    <div className="flex items-center gap-1.5 bg-white dark:bg-[#2a292d] border border-slate-200 dark:border-white/10 rounded-xl p-1 shadow-sm h-10 w-fit">
      <button 
        type="button"
        onClick={handlePrev}
        disabled={!canGoPrev}
        title={canGoPrev ? `Previous Month (${formatMonthLabel(availableMonths[currentIndex - 1])})` : "No earlier month available"}
        aria-label="Previous Month"
        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent transition-all text-slate-700 dark:text-slate-200 cursor-pointer disabled:cursor-not-allowed active:scale-95"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <div className="relative flex items-center min-w-[145px] justify-center">
        <Calendar className="w-4 h-4 text-blue-500 dark:text-blue-400 absolute left-2 pointer-events-none" />
        <select 
          value={store.selectedMonth}
          onChange={(e) => store.setSelectedMonth(e.target.value)}
          title="Select Month"
          className="appearance-none bg-transparent pl-7 pr-6 py-1 text-[13px] font-bold text-slate-800 dark:text-slate-100 outline-none cursor-pointer w-full text-center hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
        >
          {availableMonths.map(m => (
            <option key={m} value={m} className="bg-white dark:bg-[#2a292d] text-slate-800 dark:text-slate-100">
              {formatMonthLabel(m)}
            </option>
          ))}
        </select>
      </div>

      <button 
        type="button"
        onClick={handleNext}
        disabled={!canGoNext}
        title={canGoNext ? `Next Month (${formatMonthLabel(availableMonths[currentIndex + 1])})` : "No later month available"}
        aria-label="Next Month"
        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent transition-all text-slate-700 dark:text-slate-200 cursor-pointer disabled:cursor-not-allowed active:scale-95"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}
