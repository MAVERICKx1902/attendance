import React, { useState, useMemo, useEffect } from 'react';
import {
  ClipboardCheck, CheckCircle2, XCircle, Clock, Search, Filter,
  User, Calendar, AlertCircle, ArrowLeft, Building2, Check, X,
  FileText, ShieldCheck, Sparkles, AlertTriangle, Trash2, CheckSquare,
  Crown, Users
} from 'lucide-react';
import {
  LeaveRequest,
  getStoredLeaveRequests,
  approveLeaveApplication,
  rejectLeaveApplication,
  deleteLeaveApplication,
  deleteMultipleLeaveApplications,
  clearAllLeaveRequests,
  getVisibleLeaveRequestsForUser,
  getDepartmentHOD
} from '../../utils/leaveRequestStore';
import { LiquidMetalButton } from '../shared/LiquidMetalButton';

interface LeaveApprovalsViewProps {
  user: any;
  onBackToDashboard: () => void;
  showToast?: (msg: string, type?: 'success' | 'error') => void;
  onApproveCallback?: (req: LeaveRequest) => void;
  onDeleteCallback?: (req: LeaveRequest) => void;
}

export function LeaveApprovalsView({
  user,
  onBackToDashboard,
  showToast,
  onApproveCallback,
  onDeleteCallback
}: LeaveApprovalsViewProps) {
  const [allRawRequests, setAllRawRequests] = useState<LeaveRequest[]>(() => getStoredLeaveRequests());
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'Pending' | 'Approved' | 'Rejected'>('Pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [deletingReq, setDeletingReq] = useState<LeaveRequest | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBatchDeleteModal, setShowBatchDeleteModal] = useState(false);
  const [showClearAllModal, setShowClearAllModal] = useState(false);

  // Subscribe to changes from the reactive store
  useEffect(() => {
    const handleUpdate = () => {
      setAllRawRequests(getStoredLeaveRequests());
    };
    window.addEventListener('leave-requests-changed', handleUpdate);
    return () => window.removeEventListener('leave-requests-changed', handleUpdate);
  }, []);

  const isSuperuser = useMemo(() => {
    const email = String(user?.email || '').toLowerCase().trim();
    return email === 'swathi@autocratengineers.in' ||
      email === 'bala@autocratengineers.in' ||
      email === 'mvp@autocratengineers.in' ||
      String(user?.primaryRole || user?.role || '').toUpperCase() === 'ADMIN';
  }, [user]);

  const isHOD = useMemo(() => {
    const email = String(user?.email || '').toLowerCase().trim();
    const role = String(user?.primaryRole || user?.role || '').toUpperCase();
    const roles = (user?.roles || []).map((r: any) => String(r).toUpperCase());
    return !isSuperuser && (role === 'HOD' || roles.includes('HOD') ||
      email === 'abhishek@autocratengineers.in' ||
      email === 'hcabhishekgowda@autocratengineers.in' ||
      email === 'selva@autocratengineers.in' ||
      email === 'bharath@autocratengineers.in' ||
      email === 'mary@autocratengineers.in');
  }, [user, isSuperuser]);

  // Filter requests according to hierarchy and logged in user
  const requests = useMemo(() => {
    return getVisibleLeaveRequestsForUser(user, allRawRequests);
  }, [user, allRawRequests]);

  const approverName = useMemo(() => {
    return user?.name || user?.email?.split('@')[0] || 'Authorizing Officer';
  }, [user]);

  // Filtered requests
  const filteredRequests = useMemo(() => {
    return requests.filter(r => {
      const matchStatus = filterStatus === 'ALL' || r.status === filterStatus;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = !q ||
        r.emp_name.toLowerCase().includes(q) ||
        r.emp_id.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q) ||
        r.leave_type.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [requests, filterStatus, searchQuery]);

  const counts = useMemo(() => {
    return {
      all: requests.length,
      pending: requests.filter(r => r.status === 'Pending').length,
      approved: requests.filter(r => r.status === 'Approved').length,
      rejected: requests.filter(r => r.status === 'Rejected').length
    };
  }, [requests]);

  const isAllFilteredSelected = filteredRequests.length > 0 && filteredRequests.every(r => selectedIds.has(r.id));

  const toggleSelectAll = () => {
    if (isAllFilteredSelected) {
      const next = new Set(selectedIds);
      filteredRequests.forEach(r => next.delete(r.id));
      setSelectedIds(next);
    } else {
      const next = new Set(selectedIds);
      filteredRequests.forEach(r => next.add(r.id));
      setSelectedIds(next);
    }
  };

  const toggleSelectRow = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  const handleApprove = (req: LeaveRequest) => {
    const updated = approveLeaveApplication(req.id, approverName);
    if (updated) {
      if (showToast) {
        showToast(`✅ Leave approved for ${req.emp_name} (${req.days} days ${req.leave_type}).`, 'success');
      }
      if (onApproveCallback) {
        onApproveCallback(updated);
      }
    }
  };

  const handleConfirmReject = (id: string) => {
    const req = requests.find(r => r.id === id);
    const updated = rejectLeaveApplication(id, approverName, rejectReason || 'Declined by department management');
    if (updated && showToast && req) {
      showToast(`❌ Leave request for ${req.emp_name} has been rejected.`, 'error');
    }
    setRejectingId(null);
    setRejectReason('');
  };

  const handleConfirmDelete = (req: LeaveRequest) => {
    const success = deleteLeaveApplication(req.id);
    if (success) {
      if (showToast) {
        showToast(`🗑️ Leave record for ${req.emp_name} has been deleted.`, 'success');
      }
      if (onDeleteCallback) {
        onDeleteCallback(req);
      }
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(req.id);
        return next;
      });
    }
    setDeletingReq(null);
  };

  const handleConfirmBatchDelete = () => {
    const count = selectedIds.size;
    const idsToDelete = Array.from(selectedIds);
    const toDeleteReqs = requests.filter(r => selectedIds.has(r.id));
    deleteMultipleLeaveApplications(idsToDelete);
    toDeleteReqs.forEach(req => {
      if (onDeleteCallback) onDeleteCallback(req);
    });
    if (showToast) {
      showToast(`🗑️ Successfully deleted ${count} leave approval record${count > 1 ? 's' : ''}.`, 'success');
    }
    setSelectedIds(new Set());
    setShowBatchDeleteModal(false);
  };

  const handleConfirmClearAll = () => {
    const count = requests.length;
    requests.forEach(req => {
      if (onDeleteCallback) onDeleteCallback(req);
    });
    clearAllLeaveRequests();
    if (showToast) {
      showToast(`🗑️ All ${count} leave approval records have been cleared.`, 'success');
    }
    setSelectedIds(new Set());
    setShowClearAllModal(false);
  };

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-200">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToDashboard}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 transition-colors flex items-center justify-center cursor-pointer"
            title="Return to Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                Leave Approvals Hub
              </h1>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase font-mono ${
                isSuperuser
                  ? 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30'
                  : isHOD
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                    : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/25'
              }`}>
                {isSuperuser ? 'Executive Management (Swathi / Bala)' : isHOD ? `HOD Portal (${user?.department || 'Department'})` : 'HOD & HR Portal'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isSuperuser
                ? 'Review and authorize HOD & HR leave applications, plus company-wide requests'
                : isHOD
                  ? `Review and authorize leave applications submitted by ${user?.department || 'your'} department team`
                  : 'Review and authorize employee leave applications in real time'}
            </p>
          </div>
        </div>

        {/* Status Filter Badges & Batch Actions */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10 text-xs font-semibold select-none">
            {[
              { id: 'Pending', label: `Pending (${counts.pending})` },
              { id: 'Approved', label: `Approved (${counts.approved})` },
              { id: 'Rejected', label: `Rejected (${counts.rejected})` },
              { id: 'ALL', label: `All (${counts.all})` }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilterStatus(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl transition-all text-xs cursor-pointer ${
                  filterStatus === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-bold'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {counts.all > 0 && (
            <button
              onClick={() => setShowClearAllModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/20 hover:bg-rose-100 dark:hover:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/40 transition-colors cursor-pointer"
              title="Delete all leave records and reset"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">Pending Review</span>
            <div className="text-2xl font-black text-amber-900 dark:text-amber-200 font-mono mt-0.5">{counts.pending}</div>
            <span className="text-[10px] text-amber-600/80">Requires your authorization</span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5 animate-pulse" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Approved</span>
            <div className="text-2xl font-black text-emerald-900 dark:text-emerald-200 font-mono mt-0.5">{counts.approved}</div>
            <span className="text-[10px] text-emerald-600/80">Authorized leaves</span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">Rejected</span>
            <div className="text-2xl font-black text-rose-900 dark:text-rose-200 font-mono mt-0.5">{counts.rejected}</div>
            <span className="text-[10px] text-rose-600/80">Declined requests</span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-rose-500/20 text-rose-600 flex items-center justify-center">
            <XCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Total Recorded</span>
            <div className="text-2xl font-black text-indigo-900 dark:text-indigo-200 font-mono mt-0.5">{counts.all}</div>
            <span className="text-[10px] text-indigo-600/80">Cumulative requests</span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 text-indigo-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Search Bar & Multi-Select Action Bar */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Filter by employee name, ID, department or leave type..."
            className="w-full bg-white dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-slate-800 dark:text-slate-100 outline-none focus:border-theme-accent transition-colors shadow-xs"
          />
        </div>

        {selectedIds.size > 0 && (
          <div className="flex items-center justify-between p-2.5 px-4 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-xs animate-in fade-in duration-150">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-bold">
              <CheckSquare className="w-4 h-4 text-rose-500" />
              <span>{selectedIds.size} leave record{selectedIds.size === 1 ? '' : 's'} selected</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedIds(new Set())}
                className="px-2.5 py-1 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer font-semibold text-[11px]"
              >
                Deselect All
              </button>
              <button
                onClick={() => setShowBatchDeleteModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold transition-all shadow-xs active:scale-95 cursor-pointer text-xs"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Selected ({selectedIds.size})</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Requests Table / Card Container */}
      <div className="bg-white dark:bg-[#111726] rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-sm overflow-hidden">
        {filteredRequests.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ClipboardCheck className="w-10 h-10 text-slate-400 mx-auto opacity-50" />
            <h3 className="font-bold text-sm text-slate-700 dark:text-slate-300">No Leave Applications Found</h3>
            <p className="text-xs text-slate-400">There are no {filterStatus !== 'ALL' ? filterStatus.toLowerCase() : ''} leave requests matching your search.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-white/[0.03] border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 font-bold uppercase text-[10px] tracking-wider font-mono">
                <tr>
                  <th className="py-3.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllFilteredSelected}
                      onChange={toggleSelectAll}
                      title="Select or deselect all visible records"
                      className="rounded text-indigo-600 focus:ring-0 cursor-pointer w-3.5 h-3.5 accent-indigo-600"
                    />
                  </th>
                  <th className="py-3.5 px-4">Employee</th>
                  <th className="py-3.5 px-3">Type &amp; Session</th>
                  <th className="py-3.5 px-3">Dates &amp; Duration</th>
                  <th className="py-3.5 px-4">Reason &amp; Handover</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-medium text-slate-700 dark:text-slate-200">
                {filteredRequests.map(req => {
                  const isPending = req.status === 'Pending';
                  const isApproved = req.status === 'Approved';
                  const isRejected = req.status === 'Rejected';
                  const isSelected = selectedIds.has(req.id);

                  return (
                    <tr
                      key={req.id}
                      className={`hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors ${
                        isSelected ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
                      }`}
                    >
                      {/* Selection Checkbox */}
                      <td className="py-3.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(req.id)}
                          className="rounded text-indigo-600 focus:ring-0 cursor-pointer w-3.5 h-3.5 accent-indigo-600"
                        />
                      </td>

                      {/* Employee Info */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold flex items-center justify-center shrink-0 border border-indigo-500/20">
                            {req.emp_name.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <div className="font-bold text-slate-900 dark:text-white text-[13px]">{req.emp_name}</div>
                              {req.applicant_role && req.applicant_role !== 'EMPLOYEE' && (
                                <span className={`text-[9px] font-black px-1.5 py-0.2 rounded font-mono ${
                                  req.applicant_role === 'HOD'
                                    ? 'bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/30'
                                    : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                                }`}>
                                  {req.applicant_role}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono mt-0.5">
                              <span>ID: {req.emp_id}</span>
                              <span>•</span>
                              <span>{req.department}</span>
                            </div>
                            <div className="mt-1">
                              {req.target_approver_type === 'MANAGEMENT' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-bold bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30">
                                  <Crown className="w-2.5 h-2.5 text-purple-500" />
                                  Routing: Swathi / Bala (Management)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-bold bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20">
                                  <Users className="w-2.5 h-2.5 text-blue-500" />
                                  Routing: {req.target_approver_name || 'Department HOD'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Leave Type */}
                      <td className="py-3.5 px-3">
                        <div className="space-y-1">
                          <span className={`inline-block px-2 py-0.5 rounded-full font-bold font-mono text-[10px] border ${
                            req.leave_type === 'PL' ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30' :
                            req.leave_type === 'CL' ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' :
                            req.leave_type === 'SL' ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30' :
                            'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30'
                          }`}>
                            {req.leave_type} Leave
                          </span>
                          <div className="text-[10px] text-slate-400 font-sans">{req.session || 'Full Day'}</div>
                        </div>
                      </td>

                      {/* Dates & Duration */}
                      <td className="py-3.5 px-3">
                        <div className="font-mono">
                          <div className="font-bold text-slate-900 dark:text-white text-[11px]">
                            {req.start_date === req.end_date ? req.start_date : `${req.start_date} → ${req.end_date}`}
                          </div>
                          <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold mt-0.5">
                            {req.days} Day{req.days !== 1 ? 's' : ''}
                          </div>
                        </div>
                      </td>

                      {/* Reason & Handover */}
                      <td className="py-3.5 px-4 max-w-[260px]">
                        <div className="space-y-0.5">
                          <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-snug truncate" title={req.reason}>
                            {req.reason}
                          </p>
                          {req.handover && (
                            <div className="text-[10px] text-slate-400 flex items-center gap-1">
                              <span className="font-bold">Covering:</span>
                              <span className="text-slate-500 dark:text-slate-300">{req.handover}</span>
                            </div>
                          )}
                          <div className="text-[9.5px] text-slate-400 font-mono">
                            Applied: {req.applied_at.substring(0, 16)}
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-3">
                        {isPending && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
                            Pending
                          </span>
                        )}
                        {isApproved && (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                              <Check className="w-3 h-3" />
                              Approved
                            </span>
                            {req.approved_by && (
                              <div className="text-[9.5px] text-slate-400 truncate max-w-[120px]">
                                by {req.approved_by}
                              </div>
                            )}
                          </div>
                        )}
                        {isRejected && (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                              <X className="w-3 h-3" />
                              Rejected
                            </span>
                            {req.rejection_reason && (
                              <div className="text-[9.5px] text-rose-500/80 truncate max-w-[120px]" title={req.rejection_reason}>
                                {req.rejection_reason}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {isPending && (
                            <>
                              <button
                                onClick={() => handleApprove(req)}
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] shadow-xs flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
                                title="Authorize & Grant Leave"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Approve
                              </button>
                              <button
                                onClick={() => setRejectingId(req.id)}
                                className="px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 text-rose-600 border border-rose-200 dark:border-rose-900/40 font-bold text-[11px] flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
                                title="Decline Leave Request"
                              >
                                <X className="w-3.5 h-3.5" />
                                Reject
                              </button>
                            </>
                          )}
                          {!isPending && (
                            <span className="text-[10px] text-slate-400 font-mono mr-1">
                              {req.action_at ? req.action_at.substring(0, 10) : 'Processed'}
                            </span>
                          )}

                          {/* Delete option for extra approvals / applications */}
                          <button
                            onClick={() => setDeletingReq(req)}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 dark:hover:text-rose-400 transition-colors cursor-pointer"
                            title={`Delete ${req.status.toLowerCase()} leave record`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Rejection Modal */}
      {rejectingId && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111726] rounded-2xl max-w-sm w-full p-5 border border-slate-200/80 dark:border-white/10 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                Reject Leave Application
              </h3>
              <button onClick={() => setRejectingId(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 text-xs">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Reason for Rejection (optional)</label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder="e.g. Critical production schedule, insufficient staffing, etc."
                className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setRejectingId(null)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
              <LiquidMetalButton
                onClick={() => handleConfirmReject(rejectingId)}
                theme="chrome"
                height={38}
                className="min-w-[140px]"
                icon={<X className="w-3.5 h-3.5 text-rose-400" />}
              >
                Confirm Rejection
              </LiquidMetalButton>
            </div>
          </div>
        </div>
      )}

      {/* Delete Single Leave Approval Modal */}
      {deletingReq && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111726] rounded-2xl max-w-sm w-full p-5 border border-slate-200/80 dark:border-white/10 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-500" />
                Delete Leave Record
              </h3>
              <button onClick={() => setDeletingReq(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <p className="text-slate-600 dark:text-slate-300">
                Are you sure you want to delete this leave record?
              </p>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 space-y-1 font-mono text-[11px]">
                <div className="font-bold text-slate-800 dark:text-slate-200">{deletingReq.emp_name} ({deletingReq.emp_id})</div>
                <div className="text-slate-500">{deletingReq.leave_type} Leave • {deletingReq.days} Day(s) • {deletingReq.start_date}</div>
                <div className="text-[10px] text-slate-400">Status: <span className="font-bold">{deletingReq.status}</span></div>
              </div>
              <p className="text-[11px] text-rose-500 font-medium">
                This record will be permanently removed from the approvals hub.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setDeletingReq(null)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleConfirmDelete(deletingReq)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-sm flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Delete Modal */}
      {showBatchDeleteModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111726] rounded-2xl max-w-sm w-full p-5 border border-slate-200/80 dark:border-white/10 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-500" />
                Delete Selected Records
              </h3>
              <button onClick={() => setShowBatchDeleteModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <p className="text-slate-600 dark:text-slate-300">
                Are you sure you want to permanently delete the <strong className="text-rose-600 dark:text-rose-400">{selectedIds.size}</strong> selected leave record(s)?
              </p>
              <p className="text-[11px] text-rose-500 font-medium">
                This will remove all selected entries from the system.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setShowBatchDeleteModal(false)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmBatchDelete}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-sm flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Selected ({selectedIds.size})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Modal */}
      {showClearAllModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111726] rounded-2xl max-w-sm w-full p-5 border border-slate-200/80 dark:border-white/10 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                Clear All Leave Approvals
              </h3>
              <button onClick={() => setShowClearAllModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <p className="text-slate-600 dark:text-slate-300">
                Are you sure you want to clear <strong className="text-rose-600 dark:text-rose-400">all {requests.length}</strong> leave approval records?
              </p>
              <p className="text-[11px] text-rose-500 font-medium">
                This will reset the Leave Approvals Hub to an empty state.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setShowClearAllModal(false)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmClearAll}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-sm flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear All Records
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
