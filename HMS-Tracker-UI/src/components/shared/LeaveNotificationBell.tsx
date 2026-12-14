import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Bell, Calendar, Clock, ArrowRight, CheckCircle2, User, ChevronRight, Crown, Users } from 'lucide-react';
import { LeaveRequest, getStoredLeaveRequests, getVisibleLeaveRequestsForUser } from '../../utils/leaveRequestStore';

interface LeaveNotificationBellProps {
  user?: any;
  onOpenApprovals: () => void;
}

export function LeaveNotificationBell({ user, onOpenApprovals }: LeaveNotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [requests, setRequests] = useState<LeaveRequest[]>(() => getStoredLeaveRequests());
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Subscribe to updates from leaveRequestStore
  useEffect(() => {
    const handleUpdate = () => {
      setRequests(getStoredLeaveRequests());
    };
    window.addEventListener('leave-requests-changed', handleUpdate);
    return () => window.removeEventListener('leave-requests-changed', handleUpdate);
  }, []);

  const visibleRequests = useMemo(() => {
    return getVisibleLeaveRequestsForUser(user, requests);
  }, [user, requests]);

  const pendingRequests = visibleRequests.filter(r => r.status === 'Pending');
  const pendingCount = pendingRequests.length;

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Leave notifications"
        title="Leave Request Notifications (HOD / HR / Admin)"
        className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center bg-slate-100 hover:bg-slate-200/80 dark:bg-white/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer select-none group"
      >
        <Bell className={`w-4 h-4 sm:w-4.5 sm:h-4.5 transition-transform duration-300 ${pendingCount > 0 ? 'group-hover:rotate-12' : ''}`} />

        {/* Pending Badge Counter */}
        {pendingCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full px-1 py-0.5 text-[9.5px] font-black font-mono leading-none bg-rose-600 text-white border border-white dark:border-[#1e1d21] shadow-xs">
              {pendingCount}
            </span>
          </span>
        )}
      </button>

      {/* Floating Notification Popover */}
      {isOpen && (
        <div className="absolute right-0 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 top-full mt-2 w-80 sm:w-88 rounded-2xl bg-white dark:bg-[#1f1e22] border border-slate-200 dark:border-white/10 shadow-2xl shadow-black/25 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-3.5 border-b border-slate-100 dark:border-white/5 bg-slate-50/70 dark:bg-white/[0.02] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Bell className="w-3.5 h-3.5" />
              </div>
              <div>
                <h4 className="font-bold text-xs text-slate-900 dark:text-white leading-tight">
                  Leave Applications
                </h4>
                <p className="text-[10px] text-slate-400">
                  {pendingCount === 0 ? 'All caught up' : `${pendingCount} request${pendingCount !== 1 ? 's' : ''} awaiting approval`}
                </p>
              </div>
            </div>
            {pendingCount > 0 && (
              <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                Action Required
              </span>
            )}
          </div>

          {/* List of pending applications */}
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5">
            {pendingRequests.length === 0 ? (
              <div className="p-6 text-center space-y-1.5">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto opacity-80" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">No pending leave requests</p>
                <p className="text-[11px] text-slate-400">Any new submissions from employees will alert here.</p>
              </div>
            ) : (
              pendingRequests.map(req => (
                <div
                  key={req.id}
                  onClick={() => {
                    setIsOpen(false);
                    onOpenApprovals();
                  }}
                  className="p-3 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer group space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-xs text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {req.emp_name}
                      </span>
                      {req.applicant_role && req.applicant_role !== 'EMPLOYEE' && (
                        <span className="text-[8.5px] font-black px-1 rounded bg-purple-500/20 text-purple-700 dark:text-purple-300 font-mono">
                          {req.applicant_role}
                        </span>
                      )}
                    </div>
                    <span className={`text-[9.5px] font-bold font-mono px-1.5 py-0.2 rounded border ${
                      req.leave_type === 'PL' ? 'bg-blue-500/15 text-blue-600 border-blue-500/30' :
                      req.leave_type === 'CL' ? 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30' :
                      req.leave_type === 'SL' ? 'bg-amber-500/15 text-amber-600 border-amber-500/30' :
                      'bg-purple-500/15 text-purple-600 border-purple-500/30'
                    }`}>
                      {req.days}d {req.leave_type}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                    <span>{req.start_date === req.end_date ? req.start_date : `${req.start_date} → ${req.end_date}`}</span>
                    <span>{req.department}</span>
                  </div>

                  {req.target_approver_type === 'MANAGEMENT' ? (
                    <div className="flex items-center gap-1 text-[9px] text-purple-600 dark:text-purple-400 font-bold">
                      <Crown className="w-2.5 h-2.5" />
                      <span>For: Swathi / Bala (Management)</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 text-[9px] text-indigo-600 dark:text-indigo-400 font-bold">
                      <Users className="w-2.5 h-2.5" />
                      <span>For: {req.target_approver_name || 'HOD'}</span>
                    </div>
                  )}

                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate font-sans">
                    {req.reason}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Footer View All Button */}
          <div className="p-2.5 bg-slate-50 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/5">
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenApprovals();
              }}
              className="w-full py-1.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
            >
              <span>View All in Leave Approvals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
