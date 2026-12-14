import React, { useState, useMemo, useEffect } from 'react';
import {
  Settings, X, Calendar as CalendarIcon, Clock, Sparkles, CheckCircle2,
  AlertCircle, ChevronLeft, ChevronRight, User, FileText, Award,
  Shield, TrendingUp, BarChart3, Send, Check, Layers, Info, AlertTriangle,
  Crown
} from 'lucide-react';
import {
  submitLeaveApplication,
  getStoredLeaveRequests,
  resolveLeaveHierarchy,
  LeaveRequest
} from '../../utils/leaveRequestStore';
import { USER_METADATA_REGISTRY } from '../../config/security';
import { LiquidMetalButton } from './LiquidMetalButton';

interface AdvancedTrackingDrawerProps {
  user: any;
  store: any;
  processed?: any;
  showToast?: (msg: string, type?: 'success' | 'error') => void;
  onAddLeave?: (leaveData: any) => void;
}

export function AdvancedTrackingDrawer({
  user,
  store,
  processed,
  showToast,
  onAddLeave
}: AdvancedTrackingDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'balances' | 'eligibility' | 'calendar' | 'request'>('balances');

  // Allow external triggers (e.g. Hero Card Apply Leave button) to open the drawer
  useEffect(() => {
    const handleOpen = (e: any) => {
      setIsOpen(true);
      if (e?.detail?.tab) {
        setActiveTab(e.detail.tab);
      }
    };
    window.addEventListener('open-leave-drawer', handleOpen);
    return () => window.removeEventListener('open-leave-drawer', handleOpen);
  }, []);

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

    // Also check summary if not in allEmployees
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

  // Planning Calendar state
  const [plannerYear, setPlannerYear] = useState(() => new Date().getFullYear());
  const [plannerMonth, setPlannerMonth] = useState(() => new Date().getMonth()); // 0-indexed

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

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
    setActiveTab('request');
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

  // Determine hierarchy approver for applicant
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

      const created = submitLeaveApplication({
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
    }, 450);
  };

  // Keyboard shortcut to close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  return (
    <>
      {/* Semi-transparent Backdrop Overlay */}
      <div
        onClick={() => setIsOpen(false)}
        className={`fixed inset-0 z-40 bg-slate-950/40 dark:bg-black/60 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Docked Gear / Cog Toggle Button on Far Right Edge */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle Advanced Tracking Module"
        title="Leave Tracker & Application Module"
        style={{
          background: 'linear-gradient(135deg, #7b2cbf 0%, #3c096c 100%)',
          boxShadow: 'inset 0 1.5px 2px rgba(255, 255, 255, 0.45), inset 0 -2px 3px rgba(0, 0, 0, 0.4), 0 8px 24px rgba(60, 9, 108, 0.45)',
          border: '1px solid rgba(216, 180, 254, 0.4)',
          transform: isOpen ? 'translate3d(-440px, 0, 0)' : 'translate3d(4px, 0, 0)',
          transition: 'transform 400ms cubic-bezier(0.16, 1, 0.3, 1)',
          willChange: 'transform'
        }}
        className="fixed top-28 right-0 w-12 h-12 rounded-full flex items-center justify-center cursor-pointer pointer-events-auto transition-transform duration-300 hover:scale-105 active:scale-95 group z-[60] outline-none"
      >
        {/* Subtle spinning gear icon */}
        <Settings
          className={`w-6 h-6 text-white transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isOpen ? 'rotate-90' : 'group-hover:rotate-45'
          }`}
        />

        {/* Pulse ping notification beacon */}
        <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-fuchsia-400 border border-white"></span>
        </span>
      </button>

      {/* Sliding Sidebar Drawer with 60fps hardware-accelerated transform */}
      <aside
        id="advanced-tracking-drawer"
        style={{
          transform: isOpen ? 'translate3d(0, 0, 0)' : 'translate3d(100%, 0, 0)',
          transition: 'transform 400ms cubic-bezier(0.16, 1, 0.3, 1)',
          willChange: 'transform'
        }}
        className="fixed top-0 right-0 h-full w-[460px] max-w-[94vw] z-50 bg-white dark:bg-[#1c1b1f] text-slate-800 dark:text-slate-100 shadow-[-12px_0_36px_rgba(0,0,0,0.28)] border-l border-slate-200/80 dark:border-white/10 flex flex-col select-none"
      >

        {/* Drawer Header */}
        <div className="p-5 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              style={{ background: 'linear-gradient(135deg, #7b2cbf 0%, #3c096c 100%)' }}
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-md shadow-purple-600/30 border border-purple-300/30"
            >
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-extrabold text-[15px] tracking-tight text-slate-900 dark:text-white">
                  Advanced Tracking Module
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-600 dark:text-purple-300 border border-purple-500/25 uppercase font-mono">
                  Live
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Leave Entitlement, Bar Graphs &amp; Planner
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsOpen(false)}
            className="w-8 h-8 rounded-xl bg-slate-200/60 dark:bg-white/10 hover:bg-slate-300/80 dark:hover:bg-white/20 text-slate-500 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Employee Profile Selector Bar */}
        <div className="px-5 py-3 bg-purple-50/60 dark:bg-purple-950/20 border-b border-purple-100 dark:border-purple-900/40 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <User className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
            <div className="min-w-0">
              <span className="text-xs font-bold text-purple-950 dark:text-purple-200 truncate block">
                {currentEmp?.emp_name || user?.name || 'Selected Employee'}
              </span>
              <span className="text-[11px] text-purple-700/80 dark:text-purple-400/80 font-mono">
                ID: {currentEmp?.emp_id || user?.emp_id || '212030002'} • {currentEmp?.department || 'Production'}
              </span>
            </div>
          </div>

          {allEmployees.length > 1 && (
            <select
              value={selectedEmpId}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="text-[11px] font-medium bg-white dark:bg-[#252429] border border-purple-200 dark:border-purple-800/60 rounded-lg px-2.5 py-1 text-slate-700 dark:text-slate-200 outline-none max-w-[130px]"
            >
              {allEmployees.slice(0, 150).map((emp: any) => (
                <option key={emp.emp_id} value={emp.emp_id}>
                  {emp.emp_name} ({emp.emp_id})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-4 p-1.5 mx-5 mt-4 bg-slate-100 dark:bg-white/[0.04] rounded-xl border border-slate-200/80 dark:border-white/10 text-xs font-semibold">
          {[
            { id: 'balances', label: 'Balances', icon: BarChart3 },
            { id: 'eligibility', label: 'Rules', icon: Shield },
            { id: 'calendar', label: 'Planner', icon: CalendarIcon },
            { id: 'request', label: 'Apply', icon: Send }
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition-all text-[11px] cursor-pointer ${
                  isActive
                    ? 'bg-white dark:bg-purple-600 text-purple-700 dark:text-white shadow-sm font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Main Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
          {/* TAB 1: LEAVE BALANCES WITH BAR GRAPHS */}
          {activeTab === 'balances' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Overview Stat Cards */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-2xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 text-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Total Quota</span>
                  <div className="text-lg font-black text-blue-900 dark:text-blue-200 font-mono mt-0.5">
                    {employeeBalances.plTotal + employeeBalances.clTotal + employeeBalances.slTotal}
                  </div>
                  <span className="text-[10px] text-blue-500">Days / Year</span>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 text-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Available</span>
                  <div className="text-lg font-black text-emerald-900 dark:text-emerald-200 font-mono mt-0.5">
                    {(employeeBalances.pl + employeeBalances.cl + employeeBalances.sl).toFixed(1)}
                  </div>
                  <span className="text-[10px] text-emerald-500">Present Balance</span>
                </div>
                <div className="p-3 rounded-2xl bg-purple-50/70 dark:bg-purple-950/20 border border-purple-200/60 dark:border-purple-900/40 text-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">Used</span>
                  <div className="text-lg font-black text-purple-900 dark:text-purple-200 font-mono mt-0.5">
                    {(
                      (employeeBalances.plTotal - employeeBalances.pl) +
                      (employeeBalances.clTotal - employeeBalances.cl) +
                      (employeeBalances.slTotal - employeeBalances.sl)
                    ).toFixed(1)}
                  </div>
                  <span className="text-[10px] text-purple-500">Days Taken</span>
                </div>
              </div>

              {/* Bar Graphs Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <BarChart3 className="w-3.5 h-3.5 text-purple-500" />
                    Category-Wise Bar Graphs
                  </h3>
                  <span className="text-[11px] font-mono text-purple-600 dark:text-purple-400 font-semibold">
                    100% Real-time Sync
                  </span>
                </div>

                {/* 1. Privilege Leave (PL) Bar Graph */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]"></span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">Privilege Leave (PL)</span>
                    </div>
                    <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                      {employeeBalances.pl} / {employeeBalances.plTotal} Days
                    </span>
                  </div>

                  {/* Progress Track */}
                  <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-white/10 p-0.5 overflow-hidden">
                    <div
                      style={{ width: `${employeeBalances.plTotal > 0 && employeeBalances.pl > 0 ? Math.min(100, Math.max(0, (employeeBalances.pl / employeeBalances.plTotal) * 100)) : 0}%` }}
                      className={`h-full rounded-full transition-all duration-700 ease-out ${employeeBalances.plTotal > 0 && employeeBalances.pl > 0 ? 'bg-gradient-to-r from-blue-600 via-indigo-500 to-cyan-400 shadow-sm' : 'w-0 opacity-0'}`}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-0.5">
                    <span>Used: {Math.max(0, employeeBalances.plTotal - employeeBalances.pl).toFixed(1)} days</span>
                    <span>Available: {employeeBalances.pl} days</span>
                    <span>{employeeBalances.plTotal > 0 && employeeBalances.pl > 0 ? Math.round((employeeBalances.pl / employeeBalances.plTotal) * 100) : 0}% Left</span>
                  </div>
                </div>

                {/* 2. Casual Leave (CL) Bar Graph */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"></span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">Casual Leave (CL)</span>
                    </div>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {employeeBalances.cl} / {employeeBalances.clTotal} Days
                    </span>
                  </div>

                  {/* Progress Track */}
                  <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-white/10 p-0.5 overflow-hidden">
                    <div
                      style={{ width: `${employeeBalances.clTotal > 0 && employeeBalances.cl > 0 ? Math.min(100, Math.max(0, (employeeBalances.cl / employeeBalances.clTotal) * 100)) : 0}%` }}
                      className={`h-full rounded-full transition-all duration-700 ease-out ${employeeBalances.clTotal > 0 && employeeBalances.cl > 0 ? 'bg-gradient-to-r from-emerald-600 via-teal-500 to-green-400 shadow-sm' : 'w-0 opacity-0'}`}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-0.5">
                    <span>Used: {Math.max(0, employeeBalances.clTotal - employeeBalances.cl).toFixed(1)} days</span>
                    <span>Available: {employeeBalances.cl} days</span>
                    <span>{employeeBalances.clTotal > 0 && employeeBalances.cl > 0 ? Math.round((employeeBalances.cl / employeeBalances.clTotal) * 100) : 0}% Left</span>
                  </div>
                </div>

                {/* 3. Sick Leave (SL) Bar Graph */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]"></span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">Sick Leave (SL)</span>
                    </div>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                      {employeeBalances.sl} / {employeeBalances.slTotal} Days
                    </span>
                  </div>

                  {/* Progress Track */}
                  <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-white/10 p-0.5 overflow-hidden">
                    <div
                      style={{ width: `${employeeBalances.slTotal > 0 && employeeBalances.sl > 0 ? Math.min(100, Math.max(0, (employeeBalances.sl / employeeBalances.slTotal) * 100)) : 0}%` }}
                      className={`h-full rounded-full transition-all duration-700 ease-out ${employeeBalances.slTotal > 0 && employeeBalances.sl > 0 ? 'bg-gradient-to-r from-amber-600 via-yellow-500 to-orange-400 shadow-sm' : 'w-0 opacity-0'}`}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-0.5">
                    <span>Used: {Math.max(0, employeeBalances.slTotal - employeeBalances.sl).toFixed(1)} days</span>
                    <span>Available: {employeeBalances.sl} days</span>
                    <span>{employeeBalances.slTotal > 0 && employeeBalances.sl > 0 ? Math.round((employeeBalances.sl / employeeBalances.slTotal) * 100) : 0}% Left</span>
                  </div>
                </div>
              </div>

              {/* Quick Action Button */}
              <button
                onClick={() => setActiveTab('request')}
                className="w-full py-2.5 rounded-xl text-xs font-bold text-white shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all hover:brightness-110 active:scale-98"
                style={{ background: 'linear-gradient(135deg, #7b2cbf 0%, #3c096c 100%)' }}
              >
                <Send className="w-3.5 h-3.5" />
                Apply For Leave Now
              </button>
            </div>
          )}

          {/* TAB 2: LEAVE ELIGIBILITY & POLICIES */}
          {activeTab === 'eligibility' && (
            <div className="space-y-4 animate-in fade-in duration-200 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  Statutory Leave Entitlement Matrix
                </h3>
              </div>

              {/* Accrual Card */}
              <div className="p-4 rounded-2xl bg-purple-50/70 dark:bg-purple-950/20 border border-purple-200/70 dark:border-purple-900/40 space-y-2">
                <div className="flex items-center gap-2 text-purple-950 dark:text-purple-200 font-bold">
                  <TrendingUp className="w-4 h-4 text-purple-600" />
                  Monthly Accrual Velocity
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
                  <div className="bg-white dark:bg-[#1a191d] p-2 rounded-xl border border-purple-200/60 dark:border-white/5">
                    <span className="text-slate-500 block text-[10px]">PL Accrual</span>
                    <span className="font-bold text-purple-700 dark:text-purple-300">+1.50 Days / Mo</span>
                  </div>
                  <div className="bg-white dark:bg-[#1a191d] p-2 rounded-xl border border-purple-200/60 dark:border-white/5">
                    <span className="text-slate-500 block text-[10px]">CL Accrual</span>
                    <span className="font-bold text-purple-700 dark:text-purple-300">+0.50 Days / Mo</span>
                  </div>
                </div>
              </div>

              {/* Policy Rules Grid */}
              <div className="space-y-2.5">
                {[
                  {
                    title: 'Rollover & Carry Forward Limit',
                    desc: 'A maximum of 30 Privilege Leaves (PL) can be carried forward into the subsequent calendar year. Excess expires Dec 31.',
                    badge: 'Max 30 Days',
                    badgeColor: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30'
                  },
                  {
                    title: 'Encashment Eligibility',
                    desc: 'Employees maintaining balance ≥ 15 days of PL are eligible for annual financial encashment at basic salary rates.',
                    badge: 'Eligible (≥15)',
                    badgeColor: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                  },
                  {
                    title: 'Prior Notice Requirement',
                    desc: 'Planned leaves require at least 2 business days advance submission in tracker. Medical leaves require proof within 48h.',
                    badge: '2 Days Notice',
                    badgeColor: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                  },
                  {
                    title: 'Consecutive Leave Cap',
                    desc: 'Continuous leave exceeding 5 working days requires secondary Department Head authorization.',
                    badge: '5 Days Cap',
                    badgeColor: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30'
                  }
                ].map((rule, idx) => (
                  <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5 space-y-1">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-800 dark:text-slate-200">{rule.title}</h4>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${rule.badgeColor}`}>
                        {rule.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {rule.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: PLANNING CALENDAR */}
          {activeTab === 'calendar' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                    <CalendarIcon className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                    Interactive Leave Planner
                  </h3>
                  <p className="text-[11px] text-slate-500">Click any date to pre-fill your leave request</p>
                </div>

                {/* Month Navigator Controls */}
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-white/10 p-0.5 rounded-xl border border-slate-200 dark:border-white/10">
                  <button onClick={handlePrevMonth} className="p-1 hover:bg-white dark:hover:bg-white/10 rounded-lg text-slate-600 dark:text-slate-300">
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 text-[11px] font-bold font-mono">
                    {monthNames[plannerMonth].substring(0, 3)} {plannerYear}
                  </span>
                  <button onClick={handleNextMonth} className="p-1 hover:bg-white dark:hover:bg-white/10 rounded-lg text-slate-600 dark:text-slate-300">
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Day of Week Header */}
              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 uppercase">
                <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span className="text-rose-500">Sun</span>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
                {calendarGrid.map((item, idx) => {
                  if (!item) {
                    return <div key={`empty-${idx}`} className="h-9 rounded-xl bg-slate-50/50 dark:bg-white/[0.01]" />;
                  }

                  const dObj = new Date(item.dateStr + 'T00:00:00');
                  const isSun = dObj.getDay() === 0;
                  const isSelected = (requestStartDate && requestEndDate && item.dateStr >= requestStartDate && item.dateStr <= requestEndDate)
                    || item.dateStr === requestStartDate;

                  const isHoliday = (store?.holidays || []).some((h: any) => h.holiday_date === item.dateStr) || item.dateStr.endsWith('-09-14');

                  return (
                    <button
                      key={item.dateStr}
                      onClick={() => handleCalendarDayClick(item.dateStr)}
                      className={`h-9 rounded-xl flex flex-col items-center justify-center font-mono text-[11px] transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-purple-600 text-white font-bold border-purple-700 shadow-md scale-105 z-10'
                          : isHoliday
                            ? 'bg-blue-500/15 border-blue-500/30 text-blue-600 dark:text-blue-300 font-bold'
                            : isSun
                              ? 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-200/50 dark:border-rose-900/40 text-rose-500 font-bold'
                              : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200/60 dark:border-white/5 text-slate-700 dark:text-slate-300 hover:border-purple-400 hover:bg-purple-50/50'
                      }`}
                    >
                      <span>{item.dayNum}</span>
                      {isHoliday && <span className="text-[7.5px] uppercase leading-none font-sans font-bold">HOL</span>}
                      {isSelected && <span className="text-[7.5px] uppercase leading-none font-sans font-bold">PICK</span>}
                    </button>
                  );
                })}
              </div>

              {/* Calendar Legend */}
              <div className="flex flex-wrap items-center gap-3 pt-2 text-[10px] text-slate-500">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-md bg-purple-600"></span> Selected Range</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-md bg-blue-500/30 border border-blue-400"></span> Holiday</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-md bg-rose-500/30 border border-rose-400"></span> Sunday</span>
              </div>
            </div>
          )}

          {/* TAB 4: ADVANCED LEAVE REQUEST FORM */}
          {activeTab === 'request' && (
            <form onSubmit={handleLeaveFormSubmit} className="space-y-4 animate-in fade-in duration-200 text-xs">
              <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-white/10">
                <h3 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5 text-purple-600" />
                  Leave Request Application
                </h3>
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                  Duration: {calculatedDuration} Day(s)
                </span>
              </div>

              {/* Leave Type Selector */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 dark:text-slate-300 text-[11px]">Select Leave Type *</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'PL', label: 'Privilege (PL)', bal: employeeBalances.pl },
                    { id: 'CL', label: 'Casual (CL)', bal: employeeBalances.cl },
                    { id: 'SL', label: 'Sick (SL)', bal: employeeBalances.sl }
                  ].map((lt) => (
                    <button
                      type="button"
                      key={lt.id}
                      onClick={() => setRequestLeaveType(lt.id as any)}
                      className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                        requestLeaveType === lt.id
                          ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-500 text-purple-700 dark:text-purple-300 font-bold shadow-sm'
                          : 'bg-slate-50 dark:bg-white/[0.02] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <div className="text-[11px] font-bold">{lt.label}</div>
                      <div className="text-[10px] font-mono opacity-80 mt-0.5">{lt.bal} left</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Session Type */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 dark:text-slate-300 text-[11px]">Session *</label>
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  {[
                    { id: 'full', label: 'Full Day (1.0)' },
                    { id: 'first_half', label: '1st Half (0.5)' },
                    { id: 'second_half', label: '2nd Half (0.5)' }
                  ].map((sess) => (
                    <button
                      type="button"
                      key={sess.id}
                      onClick={() => setRequestSession(sess.id as any)}
                      className={`py-1.5 px-2 rounded-xl border text-center transition-all cursor-pointer ${
                        requestSession === sess.id
                          ? 'bg-purple-600 text-white font-bold border-purple-700 shadow-sm'
                          : 'bg-slate-50 dark:bg-white/[0.02] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {sess.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date Pickers */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300 text-[11px]">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={requestStartDate}
                    onChange={(e) => setRequestStartDate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-white/[0.05] border border-slate-300 dark:border-white/10 rounded-xl px-3 py-2 font-mono text-xs text-slate-800 dark:text-slate-100 outline-none focus:border-purple-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300 text-[11px]">End Date</label>
                  <input
                    type="date"
                    value={requestEndDate}
                    onChange={(e) => setRequestEndDate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-white/[0.05] border border-slate-300 dark:border-white/10 rounded-xl px-3 py-2 font-mono text-xs text-slate-800 dark:text-slate-100 outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Reason Category Chips */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 dark:text-slate-300 text-[11px]">Reason Category</label>
                <div className="flex flex-wrap gap-1.5">
                  {['Personal / Family', 'Medical / Health', 'Vacation / Travel', 'Official Work', 'Emergency'].map((cat) => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => setRequestReasonCategory(cat)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-all cursor-pointer ${
                        requestReasonCategory === cat
                          ? 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 border-purple-400 font-bold'
                          : 'bg-slate-50 dark:bg-white/[0.02] text-slate-500 border-slate-200 dark:border-white/10'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Detailed Reason */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 text-[11px]">Reason Notes</label>
                <textarea
                  rows={2}
                  value={requestReasonDetails}
                  onChange={(e) => setRequestReasonDetails(e.target.value)}
                  placeholder="Provide concise details for reporting manager..."
                  className="w-full bg-slate-50 dark:bg-white/[0.05] border border-slate-300 dark:border-white/10 rounded-xl p-2.5 text-xs text-slate-800 dark:text-slate-100 outline-none focus:border-purple-500"
                />
              </div>

              {/* Hierarchy Approval Destination Banner */}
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

              {/* Submit Button */}
              <div className="pt-1">
                <LiquidMetalButton
                  type="submit"
                  theme="purple"
                  disabled={isSubmitting}
                  fullWidth
                  height={46}
                  icon={isSubmitting ? (
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin inline-block" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  )}
                >
                  {isSubmitting ? 'Submitting Request...' : `Submit to ${routingInfo.targetApproverType === 'MANAGEMENT' ? 'Management (Swathi / Bala)' : 'Department HOD'}`}
                </LiquidMetalButton>
              </div>

              {/* Recent Requests Section */}
              {recentRequests.length > 0 && (
                <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Recent Applications ({recentRequests.length})
                  </span>
                  {recentRequests.map((req) => (
                    <div key={req.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/60 dark:border-white/5 flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 font-bold text-[11px]">
                          <span className="px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-600 dark:text-purple-300">{(req as any).leave_type || (req as any).type || 'Leave'}</span>
                          <span>{(req as any).start_date || (req as any).startDate}</span>
                        </div>
                        <p className="text-[10px] text-slate-500 truncate max-w-[220px]">{req.reason}</p>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        req.status === 'Approved'
                          ? 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-600 border-amber-500/30'
                      }`}>
                        {req.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </form>
          )}
        </div>
      </aside>
    </>
  );
}
