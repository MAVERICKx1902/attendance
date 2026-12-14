import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar as CalendarIcon, Clock, Sparkles, CheckCircle2,
  AlertCircle, ChevronLeft, ChevronRight, User, FileText, Award,
  Shield, TrendingUp, BarChart3, Send, Check, Layers, Info, AlertTriangle,
  Plus, Trash2, Crown
} from 'lucide-react';
import {
  submitLeaveApplication,
  getStoredLeaveRequests,
  deleteLeaveApplication,
  resolveLeaveHierarchy,
  LeaveRequest
} from '../../utils/leaveRequestStore';
import { USER_METADATA_REGISTRY } from '../../config/security';
import { LiquidMetalButton } from '../shared/LiquidMetalButton';

interface AdvanceLeaveTrackerViewProps {
  user: any;
  store: any;
  processed?: any;
  showToast?: (msg: string, type?: 'success' | 'error') => void;
  onAddLeave?: (leaveData: any) => void;
}

// Company holidays for the year (mirrors KNOWN_HOLIDAYS_2026 in App.tsx).
// Shown on the Holiday Calendar so employees can plan leave around them.
const COMPANY_HOLIDAYS: Record<string, string> = {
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

export function AdvanceLeaveTrackerView({
  user,
  store,
  processed,
  showToast,
  onAddLeave
}: AdvanceLeaveTrackerViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'balances' | 'eligibility' | 'calendar' | 'request' | 'applications'>('balances');

  // Selected Employee (defaults to logged-in user)
  const allEmployees = useMemo(() => {
    return store?.employees || processed?.employees || [];
  }, [store?.employees, processed?.employees]);

  const [selectedEmpId, setSelectedEmpId] = useState<string>(() => {
    return String(user?.emp_id || (user?.email && USER_METADATA_REGISTRY[user.email]?.emp_id) || '');
  });

  useEffect(() => {
    if (selectedEmpId) return;
    const initialId = user?.emp_id || (user?.email && USER_METADATA_REGISTRY[user.email]?.emp_id) || '';
    if (initialId) setSelectedEmpId(String(initialId));
  }, [user, selectedEmpId]);

  const currentEmp = useMemo(() => {
    const targetId = String(selectedEmpId || user?.emp_id || (user?.email && USER_METADATA_REGISTRY[user.email]?.emp_id) || '').trim();
    const normTarget = targetId.replace(/^0+/, '').split('.')[0];
    const uName = String(user?.name || '').toLowerCase().trim();

    if (normTarget) {
      const match = allEmployees.find((e: any) => {
        const eid = String(e.emp_id || e.id || '').replace(/^0+/, '').split('.')[0];
        const ecode = String(e.emp_code || '').replace(/^0+/, '').split('.')[0];
        const edb = String(e.db_id || '').replace(/^0+/, '').split('.')[0];
        return (
          eid === normTarget ||
          ecode === normTarget ||
          edb === normTarget ||
          ((normTarget === '212230030' || normTarget === '2011') &&
            (eid === '212230030' || eid === '2011' || ecode === '212230030' || String(e.emp_name || e.name || '').toLowerCase().includes('mervin')))
        );
      });
      if (match) return match;
    }

    if (uName && !uName.startsWith('employee ')) {
      const match = allEmployees.find((e: any) => {
        const ename = String(e.emp_name || e.name || '').toLowerCase().trim();
        return ename && (ename.includes(uName) || uName.includes(ename));
      });
      if (match) return match;
    }

    // Also check processed summary if not found in allEmployees
    const summaryList = processed?.summary || [];
    if (summaryList.length > 0 && normTarget) {
      const sumMatch = summaryList.find((s: any) => {
        const sid = String(s.emp_id || '').replace(/^0+/, '').split('.')[0];
        const scode = String(s.emp_code || '').replace(/^0+/, '').split('.')[0];
        return sid === normTarget || scode === normTarget ||
          ((normTarget === '212230030' || normTarget === '2011') &&
            (sid === '212230030' || sid === '2011' || scode === '212230030' || String(s.emp_name || '').toLowerCase().includes('mervin')));
      });
      if (sumMatch) return sumMatch;
    }

    // If authenticated user is Mervin or employee, NEVER return allEmployees[0]
    if (normTarget === '212230030' || normTarget === '2011' || uName.includes('mervin')) {
      return {
        emp_id: '212230030',
        emp_code: '212230030',
        emp_name: user?.name || 'MERVIN EZEKIEL V PANIKULAM',
        department: user?.department || '23-IT',
        designation: 'SAP Data Analyst',
        status: 'Working'
      };
    }

    if (user?.role === 'employee' && user?.emp_id) {
      return {
        emp_id: user.emp_id,
        emp_code: user.emp_id,
        emp_name: user.name || `Employee ${user.emp_id}`,
        department: user.department || 'General',
        status: 'Working'
      };
    }

    return null;
  }, [allEmployees, selectedEmpId, user, processed?.summary]);

  // Leave Balances for Current Employee
  const employeeBalances = useMemo(() => {
    if (!currentEmp) {
      return { pl: 14.54, cl: 4.5, sl: 6.0, plTotal: 18, clTotal: 6, slTotal: 6, lwp: 0 };
    }
    const empIdStr = String(currentEmp.emp_id || '');
    const normId = empIdStr.replace(/^0+/, '').split('.')[0];

    const lb = (store?.leaveBalances || []).find((b: any) => {
      const bId = String(b.emp_id || b.employeeId || b.db_id || '');
      const bNorm = bId.replace(/^0+/, '').split('.')[0];
      return bId === empIdStr || bNorm === normId;
    });

    const summaryItem = (processed?.summary || []).find((s: any) => String(s.emp_id) === empIdStr);

    const plRem = lb ? Number(lb.pl_remaining ?? (lb.pl_bal ?? (lb.pl ?? 14.54)))
      : (summaryItem ? Number(summaryItem['PL Remaining'] ?? 14.54) : 14.54);
    const clRem = lb ? Number(lb.cl_remaining ?? (lb.cl_bal ?? (lb.cl ?? 4.5)))
      : (summaryItem ? Number(summaryItem['CL Remaining'] ?? 4.5) : 4.5);
    const slRem = lb ? Number(lb.sl_remaining ?? (lb.sl_bal ?? (lb.sl ?? 6.0)))
      : (summaryItem ? Number(summaryItem['SL Remaining'] ?? 6.0) : 6.0);

    const plTot = lb ? Number(lb.pl ?? (lb.pl_total ?? (lb.plTotal ?? 18)))
      : (summaryItem ? Number(summaryItem['PL Total'] ?? 18) : 18);
    const clTot = lb ? Number(lb.cl ?? (lb.cl_total ?? (lb.clTotal ?? 6)))
      : (summaryItem ? Number(summaryItem['CL Total'] ?? 6) : 6);
    const slTot = lb ? Number(lb.sl ?? (lb.sl_total ?? (lb.slTotal ?? 6)))
      : (summaryItem ? Number(summaryItem['SL Total'] ?? 6) : 6);

    const lwpCount = summaryItem ? Number(summaryItem['LWP Days'] ?? (summaryItem['LWP Used'] ?? 0)) : 0;

    return {
      pl: isNaN(plRem) ? 14.54 : plRem,
      cl: isNaN(clRem) ? 4.5 : clRem,
      sl: isNaN(slRem) ? 6.0 : slRem,
      plTotal: isNaN(plTot) ? 18 : plTot,
      clTotal: isNaN(clTot) ? 6 : clTot,
      slTotal: isNaN(slTot) ? 6 : slTot,
      lwp: lwpCount
    };
  }, [currentEmp, store?.leaveBalances, processed?.summary]);

  const plPercent = useMemo(() => {
    return employeeBalances.plTotal > 0 && employeeBalances.pl > 0
      ? Math.min(100, Math.max(0, (employeeBalances.pl / employeeBalances.plTotal) * 100))
      : 0;
  }, [employeeBalances.pl, employeeBalances.plTotal]);

  const clPercent = useMemo(() => {
    return employeeBalances.clTotal > 0 && employeeBalances.cl > 0
      ? Math.min(100, Math.max(0, (employeeBalances.cl / employeeBalances.clTotal) * 100))
      : 0;
  }, [employeeBalances.cl, employeeBalances.clTotal]);

  const slPercent = useMemo(() => {
    return employeeBalances.slTotal > 0 && employeeBalances.sl > 0
      ? Math.min(100, Math.max(0, (employeeBalances.sl / employeeBalances.slTotal) * 100))
      : 0;
  }, [employeeBalances.sl, employeeBalances.slTotal]);

  // Planning Calendar state
  const [plannerYear, setPlannerYear] = useState(2026);
  const [plannerMonth, setPlannerMonth] = useState(8); // 8 = September (0-indexed)

  const handlePrevMonth = () => {
    if (plannerMonth === 0) {
      setPlannerMonth(11);
      setPlannerYear(y => y - 1);
    } else {
      setPlannerMonth(m => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (plannerMonth === 11) {
      setPlannerMonth(0);
      setPlannerYear(y => y + 1);
    } else {
      setPlannerMonth(m => m + 1);
    }
  };

  // Leave Request Form state
  const [requestLeaveType, setRequestLeaveType] = useState<'PL' | 'CL' | 'SL' | 'Comp-Off' | 'LWP'>('PL');
  const [requestSession, setRequestSession] = useState<'full' | 'first_half' | 'second_half'>('full');
  const [requestStartDate, setRequestStartDate] = useState('');
  const [requestEndDate, setRequestEndDate] = useState('');
  const [requestReasonCategory, setRequestReasonCategory] = useState('Personal / Family');
  const [requestReasonDetails, setRequestReasonDetails] = useState('');
  const [requestHandover, setRequestHandover] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recentRequests, setRecentRequests] = useState<LeaveRequest[]>(() => {
    return getStoredLeaveRequests();
  });

  useEffect(() => {
    const handleUpdate = () => {
      setRecentRequests(getStoredLeaveRequests());
    };
    window.addEventListener('leave-requests-changed', handleUpdate);
    return () => window.removeEventListener('leave-requests-changed', handleUpdate);
  }, []);

  // Calendar dates computation for current planner month
  const calendarGrid = useMemo(() => {
    const daysInMonth = new Date(plannerYear, plannerMonth + 1, 0).getDate();
    const firstDayIndex = (new Date(plannerYear, plannerMonth, 1).getDay() + 6) % 7; // Monday = 0

    const days = [];
    for (let i = 0; i < firstDayIndex; i++) {
      days.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${plannerYear}-${String(plannerMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ dayNum: d, dateStr });
    }
    return days;
  }, [plannerYear, plannerMonth]);

  // Handle clicking a date on the planning calendar to auto-fill form
  const handleCalendarDayClick = (dateStr: string) => {
    if (!requestStartDate || (requestStartDate && requestEndDate)) {
      setRequestStartDate(dateStr);
      setRequestEndDate(dateStr);
    } else if (requestStartDate && !requestEndDate) {
      if (dateStr >= requestStartDate) {
        setRequestEndDate(dateStr);
      } else {
        setRequestEndDate(requestStartDate);
        setRequestStartDate(dateStr);
      }
    }
    setActiveSubTab('request');
  };

  // Calculate working days duration excluding Sundays
  const calculatedDuration = useMemo(() => {
    if (!requestStartDate) return 0;
    const start = new Date(requestStartDate + 'T00:00:00');
    const end = requestEndDate ? new Date(requestEndDate + 'T00:00:00') : start;
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return 0;

    if (requestSession !== 'full') return 0.5;

    let count = 0;
    const cur = new Date(start);
    while (cur <= end) {
      if (cur.getDay() !== 0) { // Exclude Sundays
        count += 1;
      }
      cur.setDate(cur.getDate() + 1);
    }
    return count;
  }, [requestStartDate, requestEndDate, requestSession]);

  // Determine hierarchy approver for the applicant
  const routingInfo = useMemo(() => {
    return resolveLeaveHierarchy({
      email: user?.email,
      roles: user?.roles,
      primaryRole: user?.primaryRole,
      role: user?.role,
      department: currentEmp?.department || user?.department,
      emp_id: currentEmp?.emp_id || user?.emp_id,
      name: currentEmp?.emp_name || user?.name
    });
  }, [user, currentEmp]);

  // Handle Leave Request Submission
  const handleLeaveFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestStartDate) {
      if (showToast) showToast('Please select at least a start date.', 'error');
      return;
    }

    const availableBal = requestLeaveType === 'PL' ? employeeBalances.pl
      : requestLeaveType === 'CL' ? employeeBalances.cl
      : requestLeaveType === 'SL' ? employeeBalances.sl : 99;

    if (calculatedDuration > availableBal) {
      if (showToast) showToast(`Warning: Requested ${calculatedDuration} days exceeds your available ${requestLeaveType} balance (${availableBal} days).`, 'error');
    }

    setIsSubmitting(true);

    setTimeout(() => {
      const fullReason = `${requestReasonCategory}${requestReasonDetails ? `: ${requestReasonDetails}` : ''}`;
      const sessionLabel = requestSession === 'first_half' ? '1st Half' : requestSession === 'second_half' ? '2nd Half' : 'Full Day';

      submitLeaveApplication({
        emp_id: currentEmp ? String(currentEmp.emp_id) : (user?.emp_id ? String(user.emp_id) : '212030002'),
        emp_name: currentEmp?.emp_name || user?.name || 'Employee',
        department: currentEmp?.department || user?.department || 'Production',
        leave_type: requestLeaveType,
        session: sessionLabel,
        start_date: requestStartDate,
        end_date: requestEndDate || requestStartDate,
        days: calculatedDuration,
        reason: fullReason,
        handover: requestHandover,
        currentUser: user,
        applicant_email: user?.email,
        target_approver_type: routingInfo.targetApproverType,
        target_approver_name: routingInfo.targetApproverName,
        target_approver_emails: routingInfo.targetApproverEmails,
        applicant_role: routingInfo.applicantRole
      });

      setIsSubmitting(false);
      if (showToast) {
        showToast(`✅ Leave Request Submitted: ${calculatedDuration} day(s) ${requestLeaveType} sent to ${routingInfo.targetApproverName} for authorization.`, 'success');
      }

      // Reset fields
      setRequestStartDate('');
      setRequestEndDate('');
      setRequestReasonDetails('');
      setRequestHandover('');
      setActiveSubTab('applications');
    }, 450);
  };

  return (
    <div className="bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-white/10 rounded-3xl p-6 shadow-sm space-y-6 h-[560px] overflow-y-auto">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-white/5">
        <div className="flex items-center gap-3">
          <div
            style={{ background: 'linear-gradient(135deg, #304FFE 0%, #1e40af 100%)' }}
            className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-md shadow-[#304FFE]/30 border border-blue-300/30"
          >
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">
                Advance Leave
              </h2>
            </div>
          </div>
        </div>

        {/* Sub-Tab Navigation Bar (Liquid Prism Pill, mirrors main nav) */}
        <div className="relative inline-flex items-center gap-0.5 p-0.5 bg-slate-100/90 dark:bg-white/[0.04] rounded-2xl border border-slate-200/80 dark:border-white/10 backdrop-blur-md select-none overflow-x-auto shadow-sm self-start sm:self-auto max-w-full">
          {[
            { id: 'balances', label: 'Balances & Graphs', icon: BarChart3 },
            { id: 'eligibility', label: 'Policy Rules', icon: Shield },
            { id: 'calendar', label: 'Holiday Calendar', icon: CalendarIcon },
            { id: 'request', label: 'Apply For Leave', icon: Send },
            { id: 'applications', label: 'My Applications', icon: FileText }
          ].map((tab) => {
            const isActive = activeSubTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id as any)}
                className={`relative px-2.5 py-1 rounded-xl text-[11px] font-bold transition-colors duration-200 flex items-center justify-center gap-1 cursor-pointer select-none whitespace-nowrap ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="advanceLeaveSubTabPill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600 via-[#3157e8] to-indigo-600 shadow-[0_4px_16px_rgba(37,99,235,0.38),inset_0_1px_1.5px_rgba(255,255,255,0.45),inset_0_-1px_1px_rgba(0,0,0,0.2)] border border-white/30 overflow-hidden"
                  >
                    <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent pointer-events-none rounded-t-xl" />
                  </motion.span>
                )}
                <Icon className="w-3 h-3 relative z-10" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Tab Content */}
      {/* 1. BALANCES & BAR GRAPHS */}
      {activeSubTab === 'balances' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Overview Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Total Quota</span>
              <div className="text-2xl font-black text-blue-900 dark:text-blue-200 font-mono mt-1">
                {employeeBalances.plTotal + employeeBalances.clTotal + employeeBalances.slTotal}
              </div>
              <span className="text-[11px] text-blue-500 font-medium">Days / Year</span>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Available Balance</span>
              <div className="text-2xl font-black text-emerald-900 dark:text-emerald-200 font-mono mt-1">
                {(employeeBalances.pl + employeeBalances.cl + employeeBalances.sl).toFixed(1)}
              </div>
              <span className="text-[11px] text-emerald-600 font-medium">Ready to Apply</span>
            </div>
            <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Total Used</span>
              <div className="text-2xl font-black text-blue-900 dark:text-blue-200 font-mono mt-1">
                {(
                  Math.max(0, employeeBalances.plTotal - employeeBalances.pl) +
                  Math.max(0, employeeBalances.clTotal - employeeBalances.cl) +
                  Math.max(0, employeeBalances.slTotal - employeeBalances.sl)
                ).toFixed(1)}
              </div>
              <span className="text-[11px] text-blue-500 font-medium">Days Utilized</span>
            </div>
          </div>

          {/* Bar Graphs Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-blue-500" />
                Category-Wise Leave Bar Graphs
              </h3>
              <span className="text-[11px] font-mono text-blue-600 dark:text-blue-400 font-semibold">
                Real-Time Quota Breakdown
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* 1. Privilege Leave (PL) Bar Graph */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]"></span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">Privilege Leave (PL)</span>
                  </div>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                    {employeeBalances.pl} / {employeeBalances.plTotal}
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700/60 rounded-full h-3 overflow-hidden p-0.5">
                  <div
                    style={{ width: `${plPercent}%` }}
                    className={`h-full rounded-full transition-all duration-500 ${
                      plPercent > 0
                        ? 'bg-gradient-to-r from-blue-500 to-indigo-600 shadow-sm'
                        : 'w-0 opacity-0'
                    }`}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>Used: {Math.max(0, employeeBalances.plTotal - employeeBalances.pl).toFixed(1)}</span>
                  <span>{plPercent.toFixed(0)}% available</span>
                </div>
              </div>

              {/* 2. Casual Leave (CL) Bar Graph */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.6)]"></span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">Casual Leave (CL)</span>
                  </div>
                  <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                    {employeeBalances.cl} / {employeeBalances.clTotal}
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700/60 rounded-full h-3 overflow-hidden p-0.5">
                  <div
                    style={{ width: `${clPercent}%` }}
                    className={`h-full rounded-full transition-all duration-500 ${
                      clPercent > 0
                        ? 'bg-gradient-to-r from-sky-500 to-blue-600 shadow-sm'
                        : 'w-0 opacity-0'
                    }`}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>Used: {Math.max(0, employeeBalances.clTotal - employeeBalances.cl).toFixed(1)}</span>
                  <span>{clPercent.toFixed(0)}% available</span>
                </div>
              </div>

              {/* 3. Sick Leave (SL) Bar Graph */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"></span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">Sick Leave (SL)</span>
                  </div>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {employeeBalances.sl} / {employeeBalances.slTotal}
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700/60 rounded-full h-3 overflow-hidden p-0.5">
                  <div
                    style={{ width: `${slPercent}%` }}
                    className={`h-full rounded-full transition-all duration-500 ${
                      slPercent > 0
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-sm'
                        : 'w-0 opacity-0'
                    }`}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>Used: {Math.max(0, employeeBalances.slTotal - employeeBalances.sl).toFixed(1)}</span>
                  <span>{slPercent.toFixed(0)}% available</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* 2. RULES & ELIGIBILITY */}
      {activeSubTab === 'eligibility' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5 space-y-3">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-500" />
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">Annual Accrual &amp; Entitlement Policies</h4>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Permanent confirmed employees receive <strong>18 Privilege Leaves (PL)</strong>, <strong>6 Casual Leaves (CL)</strong>, and <strong>6 Sick Leaves (SL)</strong> each calendar year.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              <div className="p-3 rounded-xl bg-white dark:bg-white/[0.03] border border-slate-200/60 dark:border-white/5">
                <span className="font-bold text-blue-600 dark:text-blue-400">Privilege Leave (PL)</span>
                <p className="text-slate-500 dark:text-slate-400 mt-1 text-[11px]">
                  Requires minimum 3 days advance request. Carried forward up to 30 days maximum.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-white/[0.03] border border-slate-200/60 dark:border-white/5">
                <span className="font-bold text-sky-600 dark:text-sky-400">Casual Leave (CL)</span>
                <p className="text-slate-500 dark:text-slate-400 mt-1 text-[11px]">
                  For personal and urgent matters. Cannot be combined with PL or carried over.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. HOLIDAY CALENDAR */}
      {activeSubTab === 'calendar' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-blue-500" />
              <span className="font-bold text-xs text-slate-900 dark:text-slate-100">
                {new Date(plannerYear, plannerMonth, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={handlePrevMonth} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button onClick={handleNextMonth} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => (
              <span key={day} className={`font-mono text-[10px] font-bold ${i === 6 ? 'text-rose-500' : 'text-slate-400'}`}>
                {day}
              </span>
            ))}
            {calendarGrid.map((item, idx) => {
              if (!item) return <div key={`empty-${idx}`} className="h-10" />;
              const isSelected = (requestStartDate && item.dateStr === requestStartDate) ||
                                 (requestEndDate && item.dateStr === requestEndDate) ||
                                 (requestStartDate && requestEndDate && item.dateStr >= requestStartDate && item.dateStr <= requestEndDate);
              const isSunday = new Date(item.dateStr + 'T00:00:00').getDay() === 0;
              const holidayName = COMPANY_HOLIDAYS[item.dateStr];

              return (
                <button
                  key={item.dateStr}
                  onClick={() => handleCalendarDayClick(item.dateStr)}
                  className={`h-10 rounded-xl flex flex-col items-center justify-center font-mono text-xs transition-all relative ${
                    isSelected
                      ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-600/30'
                      : holidayName
                        ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30 font-bold hover:bg-amber-100 dark:hover:bg-amber-500/20'
                        : isSunday
                        ? 'bg-rose-50/60 dark:bg-rose-950/20 text-rose-500 dark:text-rose-400 hover:bg-rose-100'
                        : 'bg-slate-50 dark:bg-white/[0.03] text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/30'
                  }`}
                  title={holidayName || 'Click to select for leave application'}
                >
                  <span>{item.dayNum}</span>
                  {holidayName && !isSelected && <span className="w-1 h-1 rounded-full bg-amber-500 mt-0.5" />}
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-center gap-3 text-[10.5px] text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-md bg-amber-100 border border-amber-300 dark:bg-amber-500/15 dark:border-amber-500/40" />
              Holiday
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-md bg-blue-600" />
              Selected leave
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-md bg-rose-50 border border-rose-200 dark:bg-rose-950/30 dark:border-rose-900" />
              Sunday
            </span>
          </div>

          <p className="text-[11px] text-slate-400 text-center italic">
            💡 Click any date above to automatically start an application for that day.
          </p>
        </div>
      )}

      {/* 4. APPLY FOR LEAVE FORM */}
      {activeSubTab === 'request' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <form onSubmit={handleLeaveFormSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Leave Type */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Leave Type</label>
                <select
                  value={requestLeaveType}
                  onChange={(e: any) => setRequestLeaveType(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-semibold outline-none focus:border-[#304FFE]"
                >
                  <option value="PL">Privilege Leave (PL) — Avail: {employeeBalances.pl} days</option>
                  <option value="CL">Casual Leave (CL) — Avail: {employeeBalances.cl} days</option>
                  <option value="SL">Sick Leave (SL) — Avail: {employeeBalances.sl} days</option>
                  <option value="Comp-Off">Compensatory Off</option>
                  <option value="LWP">Leave Without Pay (LWP)</option>
                </select>
              </div>

              {/* Session Type */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Session</label>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-white/[0.04] p-1 rounded-xl border border-slate-200/80 dark:border-white/10 text-xs">
                  {(['full', 'first_half', 'second_half'] as const).map(sess => (
                     <button
                      key={sess}
                      type="button"
                      onClick={() => setRequestSession(sess)}
                      className={`py-1 rounded-lg font-medium text-[11px] capitalize transition-all ${
                        requestSession === sess
                          ? 'bg-white dark:bg-[#304FFE] text-[#304FFE] dark:text-white shadow-xs font-bold'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {sess === 'full' ? 'Full Day' : sess === 'first_half' ? '1st Half' : '2nd Half'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Start Date */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Start Date</label>
                <input
                  type="date"
                  required
                  value={requestStartDate}
                  onChange={(e) => setRequestStartDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-mono outline-none focus:border-[#304FFE]"
                />
              </div>

              {/* End Date */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">End Date</label>
                <input
                  type="date"
                  value={requestEndDate}
                  min={requestStartDate}
                  onChange={(e) => setRequestEndDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-mono outline-none focus:border-[#304FFE]"
                />
              </div>
            </div>

            {/* Duration Indicator */}
            {calculatedDuration > 0 && (
              <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 flex items-center justify-between text-xs">
                <span className="text-blue-900 dark:text-blue-200 font-semibold">Calculated Working Duration:</span>
                <span className="font-mono font-bold text-[#304FFE] dark:text-[#60a5fa] text-sm">
                  {calculatedDuration} Day{calculatedDuration > 1 ? 's' : ''}
                </span>
              </div>
            )}

            {/* Reason */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Reason / Notes</label>
              <textarea
                rows={2}
                placeholder="Brief reason for your manager..."
                value={requestReasonDetails}
                onChange={(e) => setRequestReasonDetails(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-xl p-3 text-xs outline-none focus:border-theme-accent"
              />
            </div>

            {/* Handover Colleague */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Covering Colleague (Optional)</label>
              <input
                type="text"
                placeholder="Colleague handling your duties..."
                value={requestHandover}
                onChange={(e) => setRequestHandover(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-xl px-3 py-2 text-xs outline-none focus:border-theme-accent"
              />
            </div>

            {/* Hierarchy Destination Banner */}
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/5 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                {routingInfo.targetApproverType === 'MANAGEMENT' ? (
                  <Crown className="w-3.5 h-3.5 text-purple-500" />
                ) : (
                  <Shield className="w-3.5 h-3.5 text-indigo-500" />
                )}
                <span>Approval Hierarchy:</span>
              </span>
              <span className={`font-bold font-mono text-[11px] px-2.5 py-0.5 rounded-full border ${
                routingInfo.targetApproverType === 'MANAGEMENT'
                  ? 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30'
                  : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/25'
              }`}>
                {routingInfo.targetApproverName}
              </span>
            </div>

            <div className="pt-1">
              <LiquidMetalButton
                type="submit"
                disabled={isSubmitting || !requestStartDate}
                fullWidth
                height={46}
                icon={isSubmitting ? (
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin inline-block" />
                ) : (
                  <Send className="w-3.5 h-3.5 text-blue-400" />
                )}
              >
                {isSubmitting ? 'Submitting Application...' : `Submit to ${routingInfo.targetApproverType === 'MANAGEMENT' ? 'Management (Swathi / Bala)' : 'Department HOD'}`}
              </LiquidMetalButton>
            </div>
          </form>
        </div>
      )}

      {/* 5. MY APPLICATIONS */}
      {activeSubTab === 'applications' && (
        <div className="space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">Your Recent Applications</h4>
            <span className="text-[10px] font-mono text-slate-400">{recentRequests.length} total</span>
          </div>
          {recentRequests.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-dashed border-slate-300 dark:border-white/10 text-center space-y-2">
              <FileText className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">No applications yet</p>
              <button
                onClick={() => setActiveSubTab('request')}
                className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Apply for leave to get started
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {[...recentRequests].reverse().map((req) => (
                <div key={req.id} className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{req.leave_type} ({req.days} days)</span>
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5">{req.start_date} {req.end_date !== req.start_date ? `to ${req.end_date}` : ''}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      req.status === 'Approved'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300'
                        : req.status === 'Rejected'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-300'
                          : 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-300'
                    }`}>
                      {req.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        deleteLeaveApplication(req.id);
                        if (showToast) showToast('🗑️ Leave application removed.');
                      }}
                      className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 dark:hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                      title="Delete application"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
