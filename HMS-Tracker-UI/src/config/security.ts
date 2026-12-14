/**
 * Centralized Role-Based Access Control (RBAC) & Security Configuration
 * Autocrat Attendance & Leave Management System (AMS-AE)
 */

// Define foundational roles
export enum UserRole {
  ADMIN = 'ADMIN',       // Superuser: Manage privileges, full app access, settings
  HR = 'HR',             // HR Access: leave, master data, payroll exports
  HOD = 'HOD',           // HOD Access: team/department views, approvals
  EMPLOYEE = 'EMPLOYEE'  // Standard access: view personal attendance & punches
}

// Work email permission mappings for Superusers, HR, and HODs
export const USER_PERMISSIONS_MATRIX: Record<string, UserRole[]> = {
  // SUPERUSERS (ADMIN + HR + HOD) - Full administrative control
  'swathi@autocratengineers.in': [UserRole.ADMIN, UserRole.HR, UserRole.HOD, UserRole.EMPLOYEE],
  'bala@autocratengineers.in':   [UserRole.ADMIN, UserRole.HR, UserRole.HOD, UserRole.EMPLOYEE],
  'mvp@autocratengineers.in':    [UserRole.ADMIN, UserRole.HR, UserRole.HOD, UserRole.EMPLOYEE],
  '44':                         [UserRole.ADMIN, UserRole.HR, UserRole.HOD, UserRole.EMPLOYEE],
  '884':                        [UserRole.ADMIN, UserRole.HR, UserRole.HOD, UserRole.EMPLOYEE],

  // HR ACCESS
  'priyadarshini@autocratengineers.in': [UserRole.HR, UserRole.HOD, UserRole.EMPLOYEE],
  'suhas@autocratengineers.in':         [UserRole.HR, UserRole.HOD, UserRole.EMPLOYEE],

  // HOD ACCESS
  'abhishek@autocratengineers.in':        [UserRole.HOD, UserRole.EMPLOYEE],
  'hcabhishekgowda@autocratengineers.in': [UserRole.HOD, UserRole.EMPLOYEE], // Alias for Abhishek
  '1112':                                 [UserRole.HOD, UserRole.EMPLOYEE],
  'selva@autocratengineers.in':           [UserRole.HOD, UserRole.EMPLOYEE], // Head of Operations, IT, Data Entry, VMC
  '1720':                                 [UserRole.HOD, UserRole.EMPLOYEE],
  'bharath@autocratengineers.in':         [UserRole.HOD, UserRole.EMPLOYEE], // Accounts
  '1053':                                 [UserRole.HOD, UserRole.EMPLOYEE],
  'mary@autocratengineers.in':            [UserRole.HOD, UserRole.EMPLOYEE], // Logistics
  '124':                                  [UserRole.HOD, UserRole.EMPLOYEE],

  // Example Corporate Employee Accounts
  'nikhil@autocratengineers.in':      [UserRole.EMPLOYEE],
  'cgshashanth@autocratengineers.in': [UserRole.EMPLOYEE],
};

export interface SecurityUser {
  email: string;
  name: string;
  roles: UserRole[];
  primaryRole: UserRole;
  role: string; // Lowercase convenience string: 'admin' | 'hr' | 'hod' | 'employee'
  department?: string;
  emp_id?: string;
}

// User Metadata Registry
export const USER_METADATA_REGISTRY: Record<string, { name: string; department?: string; emp_id?: string }> = {
  // Superusers
  'swathi@autocratengineers.in': {
    name: 'Swathi A',
    department: '20-Admin',
    emp_id: '44'
  },
  'bala@autocratengineers.in': {
    name: 'Bala (Balachander R)',
    department: '20-Admin',
    emp_id: '884'
  },
  'mvp@autocratengineers.in': {
    name: 'MERVIN EZEKIEL V PANIKULAM',
    department: '23-IT',
    emp_id: '212230030'
  },
  '212230030': {
    name: 'MERVIN EZEKIEL V PANIKULAM',
    department: '23-IT',
    emp_id: '212230030'
  },

  // HR
  'priyadarshini@autocratengineers.in': {
    name: 'Priyadarshini',
    department: '22-HR',
    emp_id: 'HR-PRIYA'
  },
  'suhas@autocratengineers.in': {
    name: 'Suhas',
    department: '22-HR',
    emp_id: 'HR-SUHAS'
  },

  // HOD
  'abhishek@autocratengineers.in': {
    name: 'Abhishek Gowda H C',
    department: '03-CNC (under Selva)',
    emp_id: '1112'
  },
  'hcabhishekgowda@autocratengineers.in': {
    name: 'H C Abhishek Gowda',
    department: '03-CNC (under Selva)',
    emp_id: '1112'
  },
  '1112': {
    name: 'Abhishek Gowda H C',
    department: '03-CNC (under Selva)',
    emp_id: '1112'
  },
  'selva@autocratengineers.in': {
    name: 'Selvadurai S K',
    department: 'Operations / IT / Data Entry / VMC',
    emp_id: '1720'
  },
  '1720': {
    name: 'Selvadurai S K',
    department: 'Operations / IT / Data Entry / VMC',
    emp_id: '1720'
  },
  'bharath@autocratengineers.in': {
    name: 'Y Bharath',
    department: '16-Accounts',
    emp_id: '1053'
  },
  '1053': {
    name: 'Y Bharath',
    department: '16-Accounts',
    emp_id: '1053'
  },
  'mary@autocratengineers.in': {
    name: 'Mary Basilica',
    department: '11-Logistics',
    emp_id: '124'
  },
  '124': {
    name: 'Mary Basilica',
    department: '11-Logistics',
    emp_id: '124'
  },

  // Employees
  'nikhil@autocratengineers.in': {
    name: 'Nikhil Ambaji Hanchate',
    department: '23-IT',
    emp_id: '212230028'
  },
  'cgshashanth@autocratengineers.in': {
    name: 'C G Shashanth',
    department: '23-IT',
    emp_id: '212230027'
  }
};

/**
 * Retrieves the stored password for an employee ID or email.
 * Defaults to '12345' (and accepts legacy '1234').
 */
export function getUserPassword(identifier: string): string {
  const clean = String(identifier || '').trim().toLowerCase();
  try {
    const saved = localStorage.getItem('autocrat_user_passwords');
    if (saved) {
      const map = JSON.parse(saved);
      if (map[clean]) return map[clean];
    }
  } catch (e) {
    console.warn("Could not read custom passwords:", e);
  }
  return '12345';
}

/**
 * Saves a new password for an employee ID or email.
 */
export function setUserPassword(identifier: string, newPass: string): boolean {
  const clean = String(identifier || '').trim().toLowerCase();
  try {
    const saved = localStorage.getItem('autocrat_user_passwords');
    const map = saved ? JSON.parse(saved) : {};
    map[clean] = newPass;
    localStorage.setItem('autocrat_user_passwords', JSON.stringify(map));
    return true;
  } catch (e) {
    console.error("Failed to save password:", e);
    return false;
  }
}

/**
 * Returns array of roles assigned to a user by email or ID.
 */
export function getUserRoles(identifier: string): UserRole[] {
  const clean = String(identifier || '').trim().toLowerCase();
  return USER_PERMISSIONS_MATRIX[clean] || [UserRole.EMPLOYEE];
}

/**
 * Determines primary highest-privilege role.
 */
export function getPrimaryRole(roles: UserRole[]): UserRole {
  if (roles.includes(UserRole.ADMIN)) return UserRole.ADMIN;
  if (roles.includes(UserRole.HR)) return UserRole.HR;
  if (roles.includes(UserRole.HOD)) return UserRole.HOD;
  return UserRole.EMPLOYEE;
}

/**
 * Checks if user holds a specific role.
 */
export function hasRole(user: any, role: UserRole | string): boolean {
  if (!user) return false;
  const roleUpper = String(role).toUpperCase();
  
  if (Array.isArray(user.roles)) {
    if (user.roles.some((r: any) => String(r).toUpperCase() === roleUpper)) return true;
  }
  
  if (String(user.primaryRole || '').toUpperCase() === roleUpper) return true;
  if (String(user.role || '').toUpperCase() === roleUpper) return true;
  
  if (user.roles?.includes(UserRole.ADMIN) || String(user.role || '').toUpperCase() === 'ADMIN') {
    return true;
  }

  return false;
}

/**
 * Checks if user has any of the requested roles.
 */
export function hasAnyRole(user: any, roles: (UserRole | string)[]): boolean {
  if (!user) return false;
  return roles.some(r => hasRole(user, r));
}

/**
 * Granular Permission Gates
 */
export const SecurityGates = {
  canManageLeaves: (user: any) => hasAnyRole(user, [UserRole.ADMIN, UserRole.HR]),
  canExportPayroll: (user: any) => hasAnyRole(user, [UserRole.ADMIN, UserRole.HR]),
  canAccessTeamViews: (user: any) => hasAnyRole(user, [UserRole.ADMIN, UserRole.HR, UserRole.HOD]),
  canApproveLeaves: (user: any) => hasAnyRole(user, [UserRole.ADMIN, UserRole.HR, UserRole.HOD]),
  canEditRules: (user: any) => hasRole(user, UserRole.ADMIN),
  isEmployeeOnly: (user: any) => !hasAnyRole(user, [UserRole.ADMIN, UserRole.HR, UserRole.HOD])
};

/**
 * Authenticates email or Employee ID and builds secure user session object.
 */
export function authenticateUser(identifier: string, password?: string, employeeRoster: any[] = []): SecurityUser | null {
  const clean = String(identifier || '').trim().toLowerCase();
  if (!clean) return null;

  // Validate password against custom saved password, default '12345', or legacy demo '1234'
  if (password !== undefined) {
    const cleanPass = password.trim();
    const storedPass = getUserPassword(clean);
    const isValid = cleanPass === storedPass || cleanPass === '12345' || cleanPass === '1234';
    if (!isValid) {
      return null;
    }
  }

  // Check if it's a known work email in USER_PERMISSIONS_MATRIX
  if (clean.includes('@')) {
    const roles = getUserRoles(clean);
    const primaryRole = getPrimaryRole(roles);
    const meta = USER_METADATA_REGISTRY[clean] || {
      name: clean.split('@')[0].toUpperCase(),
      department: 'General'
    };

    return {
      email: clean,
      name: meta.name,
      roles,
      primaryRole,
      role: primaryRole.toLowerCase(),
      department: meta.department,
      emp_id: meta.emp_id
    };
  }

  // Direct match for Mervin's Employee ID (routes directly to Employee View)
  if (clean === '212230030') {
    return {
      email: 'mvp@autocratengineers.in',
      name: 'MERVIN EZEKIEL V PANIKULAM',
      roles: [UserRole.EMPLOYEE],
      primaryRole: UserRole.EMPLOYEE,
      role: 'employee',
      department: '23-IT',
      emp_id: '212230030'
    };
  }

  // It is an Employee ID (e.g. '212230027', '44', etc.)
  // Check if any registered work email has this emp_id
  const matchingRegisteredEmail = Object.keys(USER_METADATA_REGISTRY).find(
    email => String(USER_METADATA_REGISTRY[email]?.emp_id).toLowerCase() === clean
  );

  let empName = `Employee ${clean}`;
  let empDept = 'General';
  let empId = clean;

  if (matchingRegisteredEmail) {
    const regMeta = USER_METADATA_REGISTRY[matchingRegisteredEmail];
    empName = regMeta.name;
    empDept = regMeta.department || 'General';
  } else if (employeeRoster && employeeRoster.length > 0) {
    const cleanNorm = clean.replace(/^0+/, '').split('.')[0];
    const match = employeeRoster.find(
      (e: any) => {
        const id1 = String(e.emp_id || '').trim().toLowerCase().replace(/^0+/, '').split('.')[0];
        const id2 = String(e.emp_code || '').trim().toLowerCase().replace(/^0+/, '').split('.')[0];
        const id3 = String(e.id || '').trim().toLowerCase().replace(/^0+/, '').split('.')[0];
        const id4 = String(e.db_id || '').trim().toLowerCase().replace(/^0+/, '').split('.')[0];
        return id1 === cleanNorm || id2 === cleanNorm || id3 === cleanNorm || id4 === cleanNorm;
      }
    );
    if (match) {
      empName = match.emp_name || match.name || empName;
      empDept = match.department || empDept;
      empId = String(match.emp_code || match.emp_id || match.id || clean);
    }
  }

  // If this Employee ID belongs to a registered user, use their actual roles
  let roles: UserRole[] = [UserRole.EMPLOYEE];
  if (matchingRegisteredEmail && USER_PERMISSIONS_MATRIX[matchingRegisteredEmail]) {
    roles = USER_PERMISSIONS_MATRIX[matchingRegisteredEmail];
  }
  const primaryRole = getPrimaryRole(roles);

  return {
    email: matchingRegisteredEmail || `${clean}@autocratengineers.in`,
    name: empName,
    roles,
    primaryRole,
    role: primaryRole.toLowerCase(),
    department: empDept,
    emp_id: empId
  };
}
