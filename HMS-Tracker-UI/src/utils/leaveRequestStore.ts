/**
 * Centralized Reactive Leave Requests Store
 * Handles persistence, role notifications, and HOD/HR/Admin approval workflows.
 */

export interface LeaveRequest {
  id: string;
  emp_id: string;
  emp_name: string;
  department: string;
  leave_type: 'PL' | 'CL' | 'SL' | 'Comp-Off' | 'LWP';
  session: 'Full Day' | '1st Half' | '2nd Half';
  start_date: string;
  end_date: string;
  days: number;
  reason: string;
  handover?: string;
  applied_at: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  approved_by?: string;
  action_at?: string;
  rejection_reason?: string;
  // Hierarchy fields
  applicant_role?: 'HOD' | 'HR' | 'EMPLOYEE';
  applicant_email?: string;
  target_approver_type?: 'MANAGEMENT' | 'HOD';
  target_approver_name?: string;
  target_approver_emails?: string[];
}

export interface DepartmentHODInfo {
  name: string;
  emails: string[];
  departmentCode: string;
}

/**
 * Resolves the designated HOD for a given department.
 */
export function getDepartmentHOD(department: string = ''): DepartmentHODInfo | null {
  const d = department.toLowerCase().trim();
  if (d.includes('cnc')) {
    return {
      name: 'Abhishek Gowda H C (HOD CNC)',
      emails: ['abhishek@autocratengineers.in', 'hcabhishekgowda@autocratengineers.in'],
      departmentCode: '03-CNC'
    };
  }

  // Selva is Head of Data Entry, IT, VMC, and Operations
  const isIT = d === 'it' || d === '23-it' || d.includes('23-it') || /\b(it|information technology)\b/i.test(d);
  const isDataEntry = d.includes('data entry') || d.includes('dataentry') || d.includes('23-data entry');
  const isVmcOrOps = d.includes('vmc') || d.includes('operation');

  if (isIT || isDataEntry || isVmcOrOps) {
    const deptCode = isIT ? '23-IT' : (isDataEntry ? '23-Data Entry' : '02-VMC');
    return {
      name: 'Selvadurai S K (Head of Operations / IT / Data Entry / VMC)',
      emails: ['selva@autocratengineers.in'],
      departmentCode: deptCode
    };
  }

  if (d.includes('account')) {
    return {
      name: 'Y Bharath (HOD Accounts)',
      emails: ['bharath@autocratengineers.in'],
      departmentCode: '16-Accounts'
    };
  }
  if (d.includes('logistics') || d.includes('transport')) {
    return {
      name: 'Mary Basilica (HOD Logistics)',
      emails: ['mary@autocratengineers.in'],
      departmentCode: '11-Logistics'
    };
  }
  return null;
}

/**
 * Core Hierarchy Routing:
 * - Abhishek reports directly under Selva (Head of Ops/IT/DE) -> routes directly to Selva
 * - Selva, HR, and other Top HODs apply for leave -> routed to Swathi A or Bala (Executive Management)
 * - Employees apply for leave -> routed to their departmental HOD (e.g. IT/DE/VMC -> Selva, CNC -> Abhishek)
 */
export function resolveLeaveHierarchy(applicant: {
  email?: string;
  name?: string;
  emp_id?: string;
  department?: string;
  roles?: string[];
  primaryRole?: string;
  role?: string;
}): {
  targetApproverType: 'MANAGEMENT' | 'HOD';
  targetApproverName: string;
  targetApproverEmails: string[];
  applicantRole: 'HOD' | 'HR' | 'EMPLOYEE';
} {
  const email = String(applicant.email || '').toLowerCase().trim();
  const empId = String(applicant.emp_id || '').trim();
  const role = String(applicant.primaryRole || applicant.role || '').toUpperCase();
  const roles = (applicant.roles || []).map((r: any) => String(r).toUpperCase());

  const isSuperuser = email === 'swathi@autocratengineers.in' ||
    email === 'bala@autocratengineers.in' ||
    email === 'mvp@autocratengineers.in';

  const isAbhishek = !isSuperuser && (
    email === 'abhishek@autocratengineers.in' ||
    email === 'hcabhishekgowda@autocratengineers.in' ||
    empId === '1112'
  );

  const isSelva = !isSuperuser && (
    email === 'selva@autocratengineers.in' ||
    empId === '1720'
  );

  const isHOD = !isSuperuser && (
    isAbhishek ||
    isSelva ||
    email === 'bharath@autocratengineers.in' ||
    email === 'mary@autocratengineers.in' ||
    role === 'HOD' || roles.includes('HOD')
  );

  const isHR = !isSuperuser && (
    email === 'anuraj@autocratengineers.in' ||
    email === 'priyadarshini@autocratengineers.in' ||
    role === 'HR' || roles.includes('HR')
  );

  // 1. Abhishek reports directly to Selva: routes directly to Selva
  if (isAbhishek) {
    return {
      targetApproverType: 'HOD',
      targetApproverName: 'Selvadurai S K (Head of Operations / IT / Data Entry / VMC)',
      targetApproverEmails: ['selva@autocratengineers.in'],
      applicantRole: 'HOD'
    };
  }

  // 2. Selva, HR, and other top HODs (Bharath, Mary) apply -> MUST GO TO SWATHI OR BALA
  if (isHOD || isHR) {
    return {
      targetApproverType: 'MANAGEMENT',
      targetApproverName: 'Swathi A / Bala (Management)',
      targetApproverEmails: ['swathi@autocratengineers.in', 'bala@autocratengineers.in', 'mvp@autocratengineers.in'],
      applicantRole: isHOD ? 'HOD' : 'HR'
    };
  }

  // 3. Employees apply -> MUST GO TO THEIR DEPARTMENTAL HOD
  const hod = getDepartmentHOD(applicant.department || '');
  if (hod) {
    return {
      targetApproverType: 'HOD',
      targetApproverName: hod.name,
      targetApproverEmails: hod.emails,
      applicantRole: 'EMPLOYEE'
    };
  }

  // Fallback for departments without dedicated HOD -> Swathi & Bala
  return {
    targetApproverType: 'HOD',
    targetApproverName: 'Department HOD / Swathi & Bala',
    targetApproverEmails: ['swathi@autocratengineers.in', 'bala@autocratengineers.in'],
    applicantRole: 'EMPLOYEE'
  };
}

/**
 * Checks whether the currently logged in user is authorized to review/approve a specific leave request:
 * - Swathi & Bala (Superusers/Admins): Can review all (and exclusively review Top HOD & HR leaves)
 * - Selva (Head of Ops/IT/Data Entry/VMC): Can review Abhishek's leave requests, CNC leaves, and IT / Data Entry / VMC / Operations leaves
 * - Abhishek (HOD CNC): Can review CNC employee leaves only
 * - Other HODs: Can review their respective department employee leaves
 * - HR: Can view employee leaves (NOT HOD/HR leaves, which go to Swathi/Bala)
 */
export function canUserReviewLeaveRequest(currentUser: any, req: LeaveRequest): boolean {
  if (!currentUser) return false;
  const userEmail = String(currentUser.email || '').toLowerCase().trim();
  const userEmpId = String(currentUser.emp_id || '').trim();
  const userRole = String(currentUser.primaryRole || currentUser.role || '').toUpperCase();
  const userRoles = (currentUser.roles || []).map((r: any) => String(r).toUpperCase());

  // 1. Swathi, Bala & Superusers: Full executive management authority
  const isSuperuser = userEmail === 'swathi@autocratengineers.in' ||
    userEmail === 'bala@autocratengineers.in' ||
    userEmail === 'mvp@autocratengineers.in' ||
    userRole === 'ADMIN' ||
    userRoles.includes('ADMIN');

  if (isSuperuser) {
    return true;
  }

  // A user cannot authorize their own leave request!
  if (req.emp_id && userEmpId !== '' && String(req.emp_id).trim() === userEmpId) {
    return false;
  }
  if (req.applicant_email && userEmail !== '' && req.applicant_email.toLowerCase() === userEmail) {
    return false;
  }

  const isSelvaUser = userEmail === 'selva@autocratengineers.in' || userEmpId === '1720';
  const isAbhishekUser = userEmail === 'abhishek@autocratengineers.in' || userEmail === 'hcabhishekgowda@autocratengineers.in' || userEmpId === '1112';

  // 2. Applications from HODs:
  if (req.applicant_role === 'HOD') {
    const applicantEmail = String(req.applicant_email || '').toLowerCase().trim();
    const applicantEmpId = String(req.emp_id || '').trim();
    const isApplicantAbhishek = applicantEmail === 'abhishek@autocratengineers.in' ||
      applicantEmail === 'hcabhishekgowda@autocratengineers.in' ||
      applicantEmpId === '1112';

    // If Abhishek applied for leave: Selva is his head and can review!
    if (isApplicantAbhishek && isSelvaUser) {
      return true;
    }

    // Other HOD applications (or Abhishek to non-Selva non-Superuser) must go to Swathi or Bala
    return false;
  }

  // 3. Applications from HR:
  // MUST go to Swathi or Bala! Peer HODs and HR CANNOT approve them.
  if (req.target_approver_type === 'MANAGEMENT' || req.applicant_role === 'HR') {
    return false;
  }

  // 4. Departmental HODs reviewing Employee Applications:
  const isHOD = userRole === 'HOD' || userRoles.includes('HOD') ||
    isAbhishekUser ||
    isSelvaUser ||
    userEmail === 'bharath@autocratengineers.in' ||
    userEmail === 'mary@autocratengineers.in';

  if (isHOD) {
    // Check if designated directly by email in the request
    if (req.target_approver_emails && req.target_approver_emails.map(e => e.toLowerCase()).includes(userEmail)) {
      return true;
    }

    const reqDept = String(req.department || '').toLowerCase().trim();

    // Selva heads VMC, Operations, IT, Data Entry, AND has supervisory authority over CNC (Abhishek)
    if (isSelvaUser) {
      const isIT = reqDept === 'it' || reqDept === '23-it' || reqDept.includes('23-it') || /\b(it|information technology)\b/i.test(reqDept);
      const isDataEntry = reqDept.includes('data entry') || reqDept.includes('dataentry') || reqDept.includes('23-data entry');
      const isVmcOrOps = reqDept.includes('vmc') || reqDept.includes('operation');
      const isCNC = reqDept.includes('cnc');

      if (isIT || isDataEntry || isVmcOrOps || isCNC) {
        return true;
      }
    }

    // Abhishek heads CNC only
    if (isAbhishekUser) {
      if (reqDept.includes('cnc')) {
        return true;
      }
      return false;
    }

    // Check department match for other HODs (Bharath for Accounts, Mary for Logistics)
    const hodInfo = getDepartmentHOD(currentUser.department || '');
    const reqHodInfo = getDepartmentHOD(req.department || '');
    if (hodInfo && reqHodInfo && hodInfo.departmentCode === reqHodInfo.departmentCode) {
      return true;
    }
    if (reqHodInfo && reqHodInfo.emails.map(e => e.toLowerCase()).includes(userEmail)) {
      return true;
    }
    return false;
  }

  // 5. HR Reviewing employee applications
  const isHR = userRole === 'HR' || userRoles.includes('HR');
  if (isHR) {
    return req.applicant_role !== 'HOD' && req.applicant_role !== 'HR';
  }

  return false;
}

export function getVisibleLeaveRequestsForUser(currentUser: any, requests?: LeaveRequest[]): LeaveRequest[] {
  const all = requests || getStoredLeaveRequests();
  if (!currentUser) return all;
  return all.filter(req => canUserReviewLeaveRequest(currentUser, req));
}

export function getPendingLeaveCountForUser(currentUser: any): number {
  const visible = getVisibleLeaveRequestsForUser(currentUser);
  return visible.filter(r => r.status === 'Pending').length;
}

const STORAGE_KEY = 'autocrat_hms_leave_requests';

const INITIAL_REQUESTS: LeaveRequest[] = [];

export function getStoredLeaveRequests(): LeaveRequest[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Automatically purge legacy dummy/seed requests (REQ-101, REQ-102, REQ-103)
    const cleaned = parsed
      .filter(r => !['REQ-101', 'REQ-102', 'REQ-103'].includes(r?.id))
      .map(r => {
        if (!r.target_approver_type) {
          const h = resolveLeaveHierarchy({
            emp_id: r.emp_id,
            name: r.emp_name,
            department: r.department,
            role: r.applicant_role
          });
          return {
            ...r,
            target_approver_type: h.targetApproverType,
            target_approver_name: h.targetApproverName,
            target_approver_emails: h.targetApproverEmails,
            applicant_role: h.applicantRole
          };
        }
        return r;
      });

    if (cleaned.length !== parsed.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch (e) {
    console.error('Failed to read leave requests from localStorage:', e);
    return [];
  }
}

export function saveStoredLeaveRequests(requests: LeaveRequest[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
    window.dispatchEvent(new CustomEvent('leave-requests-changed', { detail: requests }));
  } catch (e) {
    console.error('Failed to save leave requests to localStorage:', e);
  }
}

export function submitLeaveApplication(
  req: Omit<LeaveRequest, 'id' | 'applied_at' | 'status'> & {
    currentUser?: any;
    applicant_role?: 'HOD' | 'HR' | 'EMPLOYEE';
    applicant_email?: string;
  }
): LeaveRequest {
  const existing = getStoredLeaveRequests();

  const hierarchy = resolveLeaveHierarchy({
    email: req.applicant_email || req.currentUser?.email,
    roles: req.currentUser?.roles,
    primaryRole: req.currentUser?.primaryRole,
    role: req.applicant_role || req.currentUser?.role,
    department: req.department || req.currentUser?.department,
    emp_id: req.emp_id,
    name: req.emp_name
  });

  const newReq: LeaveRequest = {
    ...req,
    id: `REQ-${Math.floor(100 + Math.random() * 900)}`,
    applied_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
    status: 'Pending',
    target_approver_type: req.target_approver_type || hierarchy.targetApproverType,
    target_approver_name: req.target_approver_name || hierarchy.targetApproverName,
    target_approver_emails: req.target_approver_emails || hierarchy.targetApproverEmails,
    applicant_role: req.applicant_role || hierarchy.applicantRole,
    applicant_email: req.applicant_email || req.currentUser?.email || ''
  };
  const updated = [newReq, ...existing];
  saveStoredLeaveRequests(updated);
  return newReq;
}

export function approveLeaveApplication(id: string, approverName: string): LeaveRequest | null {
  const existing = getStoredLeaveRequests();
  let updatedReq: LeaveRequest | null = null;
  const updated = existing.map(r => {
    if (r.id === id) {
      updatedReq = {
        ...r,
        status: 'Approved',
        approved_by: approverName,
        action_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
      };
      return updatedReq;
    }
    return r;
  });
  saveStoredLeaveRequests(updated);
  return updatedReq;
}

export function rejectLeaveApplication(id: string, approverName: string, reason?: string): LeaveRequest | null {
  const existing = getStoredLeaveRequests();
  let updatedReq: LeaveRequest | null = null;
  const updated = existing.map(r => {
    if (r.id === id) {
      updatedReq = {
        ...r,
        status: 'Rejected',
        approved_by: approverName,
        action_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
        rejection_reason: reason || 'Not approved by department supervisor'
      };
      return updatedReq;
    }
    return r;
  });
  saveStoredLeaveRequests(updated);
  return updatedReq;
}

export function deleteLeaveApplication(id: string): boolean {
  const existing = getStoredLeaveRequests();
  const filtered = existing.filter(r => r.id !== id);
  if (filtered.length !== existing.length) {
    saveStoredLeaveRequests(filtered);
    return true;
  }
  return false;
}

export function deleteMultipleLeaveApplications(ids: string[]): boolean {
  if (!ids || ids.length === 0) return false;
  const idSet = new Set(ids);
  const existing = getStoredLeaveRequests();
  const filtered = existing.filter(r => !idSet.has(r.id));
  if (filtered.length !== existing.length) {
    saveStoredLeaveRequests(filtered);
    return true;
  }
  return false;
}

export function clearAllLeaveRequests(): void {
  saveStoredLeaveRequests([]);
}

export function getPendingLeaveCount(user?: any): number {
  if (user) {
    return getPendingLeaveCountForUser(user);
  }
  const requests = getStoredLeaveRequests();
  return requests.filter(r => r.status === 'Pending').length;
}

