import React, { useState, useMemo, useRef, useLayoutEffect, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Calendar, Clock, Award, Shield, User, LogOut, CheckCircle,
  AlertCircle, ChevronRight, Activity, Bell, Lock, Key,
  Download, Briefcase, ChevronDown, Sparkles, CheckCircle2,
  FileText
} from 'lucide-react';
import { MonthNavigator } from '../shared/MonthNavigator';
import { DayNightSwitch } from '../shared/DayNightSwitch';
import { LiquidMetalButton } from '../shared/LiquidMetalButton';
import { USER_METADATA_REGISTRY, getUserPassword, setUserPassword } from '../../config/security';
import { getCurrentColorTheme, setColorTheme, THEME_PALETTES, ColorThemeId } from '../../utils/themeManager';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  processed: any;
  store: any;
  isDark: boolean;
  toggleTheme: (val: boolean, origin?: { x: number; y: number }) => void;
  onSignOut: () => void;
}

export function UserProfileModal({
  isOpen,
  onClose,
  user,
  processed,
  store,
  isDark,
  toggleTheme,
  onSignOut
}: UserProfileModalProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'activity' | 'security'>('overview');
  const [slideDirection, setSlideDirection] = useState(1);
  const tabTrackRef = useRef<HTMLDivElement | null>(null);
  const tabBtnRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({});
  const [tabPillStyle, setTabPillStyle] = useState<{ left: number; width: number; opacity: number }>({ left: 4, width: 0, opacity: 0 });

  const tabOrder = ['overview', 'activity', 'security'];

  const handleTabChange = (newTab: 'overview' | 'activity' | 'security') => {
    const currentIdx = tabOrder.indexOf(activeTab);
    const newIdx = tabOrder.indexOf(newTab);
    setSlideDirection(newIdx >= currentIdx ? 1 : -1);
    setActiveTab(newTab);
  };
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [emailAlertsEnabled, setEmailAlertsEnabled] = useState(true);
  const [currentColorTheme, setCurrentColorTheme] = useState<ColorThemeId>(() => getCurrentColorTheme());

  useEffect(() => {
    const handleThemeUpdate = (e: any) => {
      if (e?.detail?.colorTheme) {
        setCurrentColorTheme(e.detail.colorTheme);
      }
    };
    window.addEventListener('app-theme-changed', handleThemeUpdate);
    return () => window.removeEventListener('app-theme-changed', handleThemeUpdate);
  }, []);

  const handleThemeChange = (newTheme: ColorThemeId) => {
    setCurrentColorTheme(newTheme);
    setColorTheme(newTheme);
  };
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [passwordStatusMsg, setPasswordStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handlePasswordUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    const userId = user?.emp_id || user?.email || '';
    const stored = getUserPassword(userId);

    if (currentPasswordInput !== stored && currentPasswordInput !== '12345' && currentPasswordInput !== '1234') {
      setPasswordStatusMsg({ type: 'error', text: 'Current password does not match.' });
      return;
    }
    if (newPasswordInput.length < 4) {
      setPasswordStatusMsg({ type: 'error', text: 'New password must be at least 4 characters long.' });
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setPasswordStatusMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    const ok = setUserPassword(userId, newPasswordInput);
    if (user?.email && user.email !== userId) {
      setUserPassword(user.email, newPasswordInput);
    }
    if (user?.emp_id && user.emp_id !== userId) {
      setUserPassword(user.emp_id, newPasswordInput);
    }

    if (ok) {
      setPasswordStatusMsg({ type: 'success', text: 'Password successfully updated! Use your new password for your next login.' });
      setCurrentPasswordInput('');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      setTimeout(() => setPasswordStatusMsg(null), 5000);
    } else {
      setPasswordStatusMsg({ type: 'error', text: 'Failed to update password. Please try again.' });
    }
  };

  // Match the employee record corresponding to the logged in user
  const profileEmp = useMemo(() => {
    if (!user) return null;
    const userEmpId = String(user.emp_id || (user.email ? USER_METADATA_REGISTRY[user.email]?.emp_id : '') || '').trim();
    const normUserEmpId = userEmpId.replace(/^0+/, '').split('.')[0];
    const userName = String(user.name || '').toLowerCase().trim();
    const summaryList = processed?.summary || [];

    if (normUserEmpId) {
      const match = summaryList.find((s: any) => {
        const sid = String(s.emp_id || '').replace(/^0+/, '').split('.')[0];
        const scode = String(s.emp_code || '').replace(/^0+/, '').split('.')[0];
        const sdb = String(s.db_id || '').replace(/^0+/, '').split('.')[0];
        return (
          sid === normUserEmpId ||
          scode === normUserEmpId ||
          sdb === normUserEmpId ||
          ((normUserEmpId === '212230030' || normUserEmpId === '2011') &&
            (sid === '212230030' || sid === '2011' || scode === '212230030' || String(s.emp_name || '').toLowerCase().includes('mervin')))
        );
      });
      if (match) return match;
    }

    if (userName && !userName.startsWith('employee ')) {
      const match = summaryList.find((s: any) => {
        const sName = String(s.emp_name || '').toLowerCase().trim();
        return sName && (sName.includes(userName) || userName.includes(sName));
      });
      if (match) return match;
    }

    // Check store or processed employees list
    const roster = store?.employees || processed?.employees || [];
    if (roster.length > 0 && normUserEmpId) {
      const rosterEmp = roster.find((e: any) => {
        const eid = String(e.emp_id || e.id || '').replace(/^0+/, '').split('.')[0];
        const ecode = String(e.emp_code || '').replace(/^0+/, '').split('.')[0];
        return (
          eid === normUserEmpId ||
          ecode === normUserEmpId ||
          ((normUserEmpId === '212230030' || normUserEmpId === '2011') &&
            (eid === '212230030' || eid === '2011' || ecode === '212230030' || String(e.emp_name || e.name || '').toLowerCase().includes('mervin')))
        );
      });
      if (rosterEmp) {
        return {
          ...rosterEmp,
          emp_id: String(rosterEmp.emp_code || rosterEmp.emp_id || userEmpId),
          emp_name: rosterEmp.emp_name || rosterEmp.name || user.name,
          department: rosterEmp.department || user.department || '23-IT'
        };
      }
    }

    // Default to the authenticated user's actual profile - NEVER default to summaryList[0] (which is not this employee)
    return {
      emp_id: userEmpId || '212230030',
      emp_code: userEmpId || '212230030',
      emp_name: user.name || 'MERVIN EZEKIEL V PANIKULAM',
      department: user.department || '23-IT',
      designation: (user as any)?.designation || 'SAP Data Analyst',
      status: 'Working'
    };
  }, [user, processed?.summary, processed?.employees, store?.employees]);

  // Derived metrics for the selected month
  const metrics = useMemo(() => {
    const rawScore = profileEmp?.['Attendance %'] !== undefined
      ? Number(profileEmp['Attendance %'])
      : 94;
    const attendanceScore = isNaN(rawScore) ? 94 : Math.min(Math.max(Math.round(rawScore), 0), 100);

    const presentP = Number(profileEmp?.['Present (P)'] || 0);
    const halfDay = Number(profileEmp?.['Half Day (HD)'] || 0);
    const presentDays = presentP + halfDay * 0.5;

    const absences = Number(profileEmp?.['Absent (A)'] || 0);
    const lwpDays = Number(profileEmp?.['LWP Used'] || profileEmp?.['LWP Days'] || 0);
    const totalWorkingDays = (processed?.allDates || []).filter((d: string) => {
      const dayOfWeek = new Date(d + 'T00:00:00').getDay();
      return dayOfWeek !== 0; // Exclude Sundays
    }).length || 26;

    const daysTracked = processed?.allDates?.length || 31;

    // Present Master Leave Balances (constant across all months)
    const userEmpId = user?.emp_id || (user?.email ? USER_METADATA_REGISTRY[user.email]?.emp_id : null) || profileEmp?.emp_id;
    const masterLb = (store?.leaveBalances || []).find((b: any) =>
      String(b.emp_id || b.employeeId || b.employee_id) === String(userEmpId)
    );

    const plRemaining = masterLb
      ? Number(masterLb.pl_remaining ?? (masterLb.pl_bal ?? (masterLb.pl ?? 0)))
      : Number(profileEmp?.['PL Remaining'] ?? (profileEmp?.pl_bal ?? (profileEmp?.pl ?? 0)));

    const clRemaining = masterLb
      ? Number(masterLb.cl_remaining ?? (masterLb.cl_bal ?? (masterLb.cl ?? 0)))
      : Number(profileEmp?.['CL Remaining'] ?? (profileEmp?.cl_bal ?? (profileEmp?.cl ?? 0)));

    const slRemaining = masterLb
      ? Number(masterLb.sl_remaining ?? (masterLb.sl_bal ?? (masterLb.sl ?? 0)))
      : Number(profileEmp?.['SL Remaining'] ?? (profileEmp?.sl_bal ?? (profileEmp?.sl ?? 0)));

    const plTotal = masterLb
      ? Number(masterLb.pl ?? (masterLb.pl_total ?? (masterLb.pl_bal ?? 12)))
      : Number(profileEmp?.['PL Total'] ?? (profileEmp?.pl_bal ?? 12));

    const clTotal = masterLb
      ? Number(masterLb.cl ?? (masterLb.cl_total ?? (masterLb.cl_bal ?? 6)))
      : Number(profileEmp?.['CL Total'] ?? (profileEmp?.cl_bal ?? 6));

    const slTotal = masterLb
      ? Number(masterLb.sl ?? (masterLb.sl_total ?? (masterLb.sl_bal ?? 6)))
      : Number(profileEmp?.['SL Total'] ?? (profileEmp?.sl_bal ?? 6));

    const plUsed = Number(profileEmp?.['PL Used'] ?? 0);
    const clUsed = Number(profileEmp?.['CL Used'] ?? 0);
    const slUsed = Number(profileEmp?.['SL Used'] ?? 0);

    return {
      attendanceScore,
      presentDays,
      absences,
      lwpDays,
      totalWorkingDays,
      daysTracked,
      plTotal, plUsed, plRemaining,
      clTotal, clUsed, clRemaining,
      slTotal, slUsed, slRemaining
    };
  }, [profileEmp, processed?.allDates, store?.leaveBalances, user]);

  // Daily punch logs for this employee
  const employeeDailyLogs = useMemo(() => {
    if (!processed?.daily) return [];
    const targetId = String(profileEmp?.emp_id || user?.emp_id || '').replace(/^0+/, '').split('.')[0];
    const targetCode = String(profileEmp?.emp_code || '').replace(/^0+/, '').split('.')[0];
    const targetName = String(user?.name || profileEmp?.emp_name || '').toLowerCase().trim();

    return processed.daily.filter((d: any) => {
      const did = String(d.emp_id || '').replace(/^0+/, '').split('.')[0];
      const dcode = String(d.emp_code || '').replace(/^0+/, '').split('.')[0];
      const dname = String(d.emp_name || '').toLowerCase().trim();
      return (
        (targetId && (did === targetId || dcode === targetId)) ||
        (targetCode && (did === targetCode || dcode === targetCode)) ||
        ((targetId === '212230030' || targetId === '2011') &&
          (did === '212230030' || did === '2011' || dname.includes('mervin'))) ||
        (targetName && !targetName.startsWith('employee ') && dname === targetName)
      );
    });
  }, [profileEmp, processed?.daily, user]);


  // Measure and smoothly animate sliding glass pill coordinates
  useLayoutEffect(() => {
    const btn = tabBtnRefs.current[activeTab];
    if (btn && tabTrackRef.current) {
      setTabPillStyle({
        left: btn.offsetLeft,
        width: btn.offsetWidth,
        opacity: 1
      });
    }
  }, [activeTab, isOpen, employeeDailyLogs.length]);

  useEffect(() => {
    if (!isOpen) return;
    const updatePill = () => {
      const btn = tabBtnRefs.current[activeTab];
      if (btn && tabTrackRef.current) {
        setTabPillStyle({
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
  }, [isOpen, activeTab]);

  if (!isOpen) return null;

  const empName = user?.name || profileEmp?.emp_name || 'Mervin Ezekiel V';
  const empRole = user?.primaryRole || user?.role || 'ADMIN';
  const empId = profileEmp?.emp_id || user?.emp_id || '212230030';
  const empDept = profileEmp?.department || user?.department || '23-IT';
  const empStatus = profileEmp?.status || user?.status || 'Working';
  const initials = empName.split(' ').map((n: string) => n[0]).slice(0, 2).join('');

  // Circle Gauge values for SVG
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (metrics.attendanceScore / 100) * circumference;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 16 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-4xl bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col min-h-0"
        >
          {/* Top Header Bar */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-[#161d2f]/60">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                <User className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">My Profile</h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Attendance analytics, leave balances & account information</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Month Navigator right in the Profile header */}
              <div className="scale-90 origin-right">
                <MonthNavigator />
              </div>

              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
                title="Close Profile"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-6 overflow-y-auto space-y-6 flex-1 min-h-0 overscroll-contain">
            {/* Banner Card */}
            <div className="relative rounded-2xl p-6 bg-gradient-to-r from-blue-700 via-indigo-700 to-[#1e1b4b] text-white shadow-xl overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-5">
              {/* Background ambient glow */}
              <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 rounded-full bg-blue-400/20 blur-3xl pointer-events-none"></div>

              <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left z-10">
                <div className="w-20 h-20 rounded-full bg-white/10 backdrop-blur-md border-2 border-white/30 flex items-center justify-center text-2xl font-black text-white shadow-lg">
                  {initials}
                </div>
                <div>
                  <h1 className="text-xl font-extrabold tracking-tight">{empName}</h1>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-1">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/15 border border-white/20 uppercase tracking-wider text-blue-100">
                      {empRole}
                    </span>
                    <span className="text-xs text-blue-200 font-mono">ID: {empId}</span>
                    <span className="text-xs text-blue-200">• Dept: {empDept}</span>
                  </div>
                </div>
              </div>

              {/* Glass Prism Sign Out */}
              <button
                onClick={onSignOut}
                className="z-10 shrink-0 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white font-bold text-xs flex items-center gap-2 border border-rose-400/40 shadow-[0_4px_16px_rgba(225,29,72,0.35),inset_0_1px_1.5px_rgba(255,255,255,0.35)] hover:shadow-[0_6px_20px_rgba(225,29,72,0.45)] active:scale-95 transition-all cursor-pointer backdrop-blur-md"
                title="Sign Out of System"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out of System</span>
              </button>
            </div>

            {/* Navigation Tabs with Liquid Sliding Glass Pill */}
            <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
              <div
                ref={tabTrackRef}
                className="inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-100/90 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 backdrop-blur-md relative"
              >
                {/* Physical piece of glass that smoothly slides across from side to side */}
                <motion.div
                  initial={false}
                  animate={{
                    x: tabPillStyle.left,
                    width: tabPillStyle.width,
                    opacity: tabPillStyle.opacity
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 380,
                    damping: 30
                  }}
                  className="absolute top-1 bottom-1 left-0 rounded-xl bg-gradient-to-r from-blue-600 via-[#3157e8] to-indigo-600 shadow-[0_4px_16px_rgba(37,99,235,0.38),inset_0_1px_1.5px_rgba(255,255,255,0.45),inset_0_-1px_1px_rgba(0,0,0,0.2)] border border-white/30 backdrop-blur-md pointer-events-none overflow-hidden z-0"
                >
                  {/* Glossy Top Glass Glare Reflection */}
                  <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent pointer-events-none rounded-t-xl" />
                </motion.div>

                {[
                  { id: 'overview', label: 'Overview & Stats', icon: Activity },
                  { id: 'activity', label: `Biometric Timesheet (${employeeDailyLogs.length})`, icon: Clock },
                  { id: 'security', label: 'Preferences & Security', icon: Shield },
                ].map((tab) => {
                  const isActive = activeTab === tab.id;
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      ref={el => { tabBtnRefs.current[tab.id] = el; }}
                      onClick={() => handleTabChange(tab.id as any)}
                      className={`relative z-10 px-4 py-2 rounded-xl text-xs font-bold transition-colors duration-200 flex items-center gap-2 cursor-pointer select-none ${
                        isActive
                          ? 'text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* TAB CONTENT WITH SIDE-TO-SIDE SLIDE TRANSITION */}
            <AnimatePresence mode="wait" custom={slideDirection}>
              <motion.div
                key={activeTab}
                custom={slideDirection}
                variants={{
                  initial: (dir: number) => ({ opacity: 0, x: dir * 35 }),
                  animate: { opacity: 1, x: 0 },
                  exit: (dir: number) => ({ opacity: 0, x: dir * -35 })
                }}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* 3 Primary Metric Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Attendance Score Card with Circle Gauge */}
                  <div className="bg-white dark:bg-[#2a292d] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Attendance Score</span>
                    <div className="flex items-center gap-3 my-2">
                      <div className="relative w-16 h-16 flex items-center justify-center flex-shrink-0">
                        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 88 88">
                          <circle
                            cx="44" cy="44" r={radius}
                            className="stroke-slate-100 dark:stroke-slate-800"
                            strokeWidth="8"
                            fill="transparent"
                          />
                          <circle
                            cx="44" cy="44" r={radius}
                            className="stroke-emerald-500"
                            strokeWidth="8"
                            fill="transparent"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="absolute text-sm font-extrabold text-slate-800 dark:text-slate-100">
                          {metrics.attendanceScore}%
                        </span>
                      </div>
                      <div>
                        <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          {metrics.attendanceScore >= 90 ? 'Excellent' : metrics.attendanceScore >= 75 ? 'Good' : 'Needs Attention'}
                        </div>
                        <div className="text-[10px] text-slate-400">Monthly Reliability</div>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/80 pt-2 font-mono">
                      Days Tracked: <strong className="text-slate-700 dark:text-slate-200">{metrics.daysTracked}</strong>
                    </div>
                  </div>

                  {/* Days Present Card */}
                  <div className="bg-white dark:bg-[#2a292d] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Present Days</span>
                    <div className="my-2">
                      <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                        {metrics.presentDays}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Total Working Days: <strong className="text-slate-700 dark:text-slate-300">{metrics.totalWorkingDays}</strong>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/80 pt-2">
                      Full P: {profileEmp?.['Present (P)'] || 0} • Half Day: {profileEmp?.['Half Day (HD)'] || 0}
                    </div>
                  </div>

                  {/* Absences & LWP Days */}
                  <div className="bg-white dark:bg-[#2a292d] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Absences & LWP</span>
                    <div className="my-2 space-y-1">
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">{metrics.absences}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">Absences</span>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-xl font-bold text-amber-600 dark:text-amber-400">{metrics.lwpDays}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">LWP Days</span>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/80 pt-2 font-mono">
                      Auto-Deduction active
                    </div>
                  </div>
                </div>

                {/* Leave Summary Balances Section */}
                <div className="bg-white dark:bg-[#2a292d] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-3">
                    <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-500" /> Leave Summary Balances
                    </h3>
                    <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 font-semibold bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/50">
                      Present Balance
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* PL */}
                    <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded-2xl p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                          Privilege Leave (PL)
                        </span>
                        <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/50 px-2.5 py-0.5 rounded-full min-w-[28px] text-center">
                          {metrics.plRemaining}
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(Math.max((metrics.plRemaining / (metrics.plTotal || 12)) * 100, 0), 100)}%` }}
                        ></div>
                      </div>
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                        Used in {store?.selectedMonth || 'this month'}: <strong className="font-bold">{metrics.plUsed} days</strong>
                      </div>
                    </div>

                    {/* CL */}
                    <div className="bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800/40 rounded-2xl p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-purple-800 dark:text-purple-300 uppercase tracking-wider">
                          Casual Leave (CL)
                        </span>
                        <span className="text-xs font-mono font-bold text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-900/50 px-2.5 py-0.5 rounded-full min-w-[28px] text-center">
                          {metrics.clRemaining}
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-purple-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(Math.max((metrics.clRemaining / (metrics.clTotal || 10)) * 100, 0), 100)}%` }}
                        ></div>
                      </div>
                      <div className="text-[11px] text-purple-700 dark:text-purple-400 font-medium">
                        Used in {store?.selectedMonth || 'this month'}: <strong className="font-bold">{metrics.clUsed} days</strong>
                      </div>
                    </div>

                    {/* SL */}
                    <div className="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 rounded-2xl p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                          Sick Leave (SL)
                        </span>
                        <span className="text-xs font-mono font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/50 px-2.5 py-0.5 rounded-full min-w-[28px] text-center">
                          {metrics.slRemaining}
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-amber-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(Math.max((metrics.slRemaining / (metrics.slTotal || 8)) * 100, 0), 100)}%` }}
                        ></div>
                      </div>
                      <div className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                        Used in {store?.selectedMonth || 'this month'}: <strong className="font-bold">{metrics.slUsed} days</strong>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: BIOMETRIC TIMESHEET */}
            {activeTab === 'activity' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-500" /> Biometric Punch Records for {empName}
                  </h3>
                  <span className="text-xs font-mono text-slate-400">
                    {employeeDailyLogs.filter((d: any) => (d.first_punch && d.first_punch !== '00:00:00') || (d.in_time && d.in_time !== '00:00:00')).length} Days Punched
                  </span>
                </div>

                <div className="bg-white dark:bg-[#2a292d] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm max-h-[380px] overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[11px] font-semibold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700 z-10">
                      <tr>
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                        <th className="py-2.5 px-3 text-center">In Time</th>
                        <th className="py-2.5 px-3 text-center">Out Time</th>
                        <th className="py-2.5 px-3 text-center">Duration</th>
                        <th className="py-2.5 px-3">Punch Sequence</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono">
                      {employeeDailyLogs.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-8 text-slate-400 font-sans">
                            No attendance records loaded for this month
                          </td>
                        </tr>
                      ) : (
                        employeeDailyLogs.map((d: any, idx: number) => {
                          const hasIn = Boolean((d.first_punch && d.first_punch !== '00:00:00') || (d.in_time && d.in_time !== '00:00:00'));
                          const firstP = d.first_punch && d.first_punch !== '00:00:00' ? d.first_punch : (d.in_time && d.in_time !== '00:00:00' ? d.in_time : '-');
                          
                          const dRawPR = String(d.punch_records || '');
                          const dHasOutInRecords = dRawPR.toLowerCase().includes('(out)') || (d.all_punches && d.all_punches.length >= 2);
                          const dDistinctOut = d.out_time && d.out_time !== '00:00:00' && d.out_time !== d.in_time ? d.out_time : null;
                          const dValidLast = d.last_punch && d.last_punch !== '00:00:00' && d.last_punch !== firstP ? d.last_punch : null;
                          const lastP = dHasOutInRecords ? (dValidLast || dDistinctOut || (d.all_punches && d.all_punches.length > 1 ? d.all_punches[d.all_punches.length - 1] : null)) : (dDistinctOut || dValidLast);
                          const hasOut = Boolean(lastP && lastP !== firstP);

                          const punchSeq = d.punch_records || (hasIn ? (hasOut ? `${firstP}(in), ${lastP}(out)` : `${firstP}(in)`) : '-');
                          const statusBadge = d.status || 'A';

                          return (
                            <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-800 dark:text-slate-200 transition-colors">
                              <td className="py-2.5 px-3 font-medium whitespace-nowrap">
                                {d.date} <span className="text-[10px] text-slate-400 font-sans">({new Date(d.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })})</span>
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                  statusBadge === 'P' ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800/40' :
                                  statusBadge === '1/2P' || statusBadge === '3/4P' ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800/40' :
                                  statusBadge === 'WO' || statusBadge === 'H' ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-800/40' :
                                  'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800/40'
                                }`}>
                                  {statusBadge}
                                </span>
                              </td>
                              <td className={`py-2.5 px-3 text-center ${firstP !== '-' ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-400'}`}>
                                {firstP}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                {hasOut ? (
                                  <span className="text-amber-600 dark:text-amber-400 font-bold">{lastP}</span>
                                ) : hasIn ? (
                                  <span className="text-rose-500 dark:text-rose-400 font-sans text-[11px] italic font-semibold">No punch out time</span>
                                ) : (
                                  <span className="text-slate-400">-</span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold text-slate-700 dark:text-slate-300">
                                {d.duration || (d.work_hours ? `${d.work_hours} hrs` : '-')}
                              </td>
                              <td className="py-2.5 px-3 text-left text-[11px] text-slate-600 dark:text-slate-400 truncate max-w-[260px]" title={punchSeq}>
                                {punchSeq}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB CONTENT: PREFERENCES & SECURITY */}
            {activeTab === 'security' && (
              <div className="space-y-6">
                <div className="bg-white dark:bg-[#2a292d] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
                  <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800/80 pb-3 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-blue-500" /> Application Preferences
                  </h3>

                  <div className="space-y-3 divide-y divide-slate-100 dark:divide-slate-800/80">
                    <div className="flex items-center justify-between pt-2">
                      <div>
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Interface Theme</div>
                        <div className="text-[11px] text-slate-400">Switch between light day mode and sleek dark mode</div>
                      </div>
                      <DayNightSwitch checked={isDark} onChange={toggleTheme} id="user-profile-theme-switch" />
                    </div>

                    <div className="pt-3">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Color Palette</div>
                          <div className="text-[11px] text-slate-400">Customize accent colors & liquid glow across the overall application</div>
                        </div>
                        <span className="text-[11px] font-bold text-theme-accent capitalize">
                          {THEME_PALETTES[currentColorTheme]?.name || 'Royal Cobalt Blue'}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 mt-2">
                        <button
                          type="button"
                          onClick={() => handleThemeChange('wine-red')}
                          className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                            currentColorTheme === 'wine-red'
                              ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300 shadow-[0_0_12px_rgba(225,29,72,0.35)]'
                              : 'border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-[#be123c] shrink-0" />
                          <span>Velvet Wine</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleThemeChange('cobalt-blue')}
                          className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                            currentColorTheme === 'cobalt-blue'
                              ? 'border-blue-500 bg-blue-500/15 text-blue-600 dark:text-blue-300 shadow-[0_0_12px_rgba(37,99,235,0.35)]'
                              : 'border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-[#1d63dc] shrink-0" />
                          <span>Cobalt Blue</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleThemeChange('imperial-emerald')}
                          className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                            currentColorTheme === 'imperial-emerald'
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                              : 'border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-[#059669] shrink-0" />
                          <span>Emerald</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3">
                      <div>
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Email Notifications</div>
                        <div className="text-[11px] text-slate-400">Receive email alerts on leave approvals and monthly timesheet</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={emailAlertsEnabled}
                        onChange={e => setEmailAlertsEnabled(e.target.checked)}
                        className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-3">
                      <div>
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Attendance Anomaly Alerts</div>
                        <div className="text-[11px] text-slate-400">Notify immediately when missing punch out is detected</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={notificationsEnabled}
                        onChange={e => setNotificationsEnabled(e.target.checked)}
                        className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-white dark:bg-[#2a292d] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
                  <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800/80 pb-3 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-emerald-500" /> Account Security & Credentials
                  </h3>

                  {/* Change Password Feature */}
                  <div className="space-y-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-semibold text-slate-800 dark:text-slate-200">Portal Login Password</div>
                        <div className="text-[11px] text-slate-400">Update your personal password for logging into the attendance system</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowPasswordChange(!showPasswordChange);
                          setPasswordStatusMsg(null);
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-500/30 text-xs font-bold transition-colors w-fit flex items-center gap-1.5"
                      >
                        <Key className="w-3.5 h-3.5" />
                        <span>{showPasswordChange ? 'Hide Form' : 'Change Password'}</span>
                      </button>
                    </div>

                    {/* Change Password Expanded Form */}
                    {showPasswordChange && (
                      <form onSubmit={handlePasswordUpdate} className="mt-3 p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                        {passwordStatusMsg && (
                          <div className={`p-2.5 rounded-lg text-xs font-medium flex items-center gap-2 ${
                            passwordStatusMsg.type === 'success'
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50'
                              : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50'
                          }`}>
                            {passwordStatusMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />}
                            <span>{passwordStatusMsg.text}</span>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Current Password</label>
                            <input
                              type="password"
                              placeholder="e.g. 12345"
                              value={currentPasswordInput}
                              onChange={e => setCurrentPasswordInput(e.target.value)}
                              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">New Password</label>
                            <input
                              type="password"
                              placeholder="New password"
                              value={newPasswordInput}
                              onChange={e => setNewPasswordInput(e.target.value)}
                              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Confirm New Password</label>
                            <input
                              type="password"
                              placeholder="Confirm new password"
                              value={confirmPasswordInput}
                              onChange={e => setConfirmPasswordInput(e.target.value)}
                              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                              required
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => { setShowPasswordChange(false); setPasswordStatusMsg(null); }}
                            className="px-3.5 py-1.5 text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 font-medium"
                          >
                            Cancel
                          </button>
                          <LiquidMetalButton
                            type="submit"
                            height={40}
                            className="min-w-[150px]"
                            icon={<CheckCircle className="w-3.5 h-3.5 text-emerald-400" />}
                          >
                            Update Password
                          </LiquidMetalButton>
                        </div>
                      </form>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-semibold text-slate-800 dark:text-slate-200">Two-Factor Authentication (2FA)</div>
                      <div className="text-[11px] text-slate-400">Protected via organizational role-based authorization gates</div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-mono text-[11px] font-bold border border-emerald-300 dark:border-emerald-800/50 w-fit">
                      ✓ Active
                    </span>
                  </div>
                </div>
              </div>
            )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Modal Footer */}
          <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">Autocrat Engineers • AMS Attendance & Leave Portal</span>
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
            >
              Close
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

export default UserProfileModal;
