/**
 * Master Department and Designation Lookups
 * Synced directly with PostgreSQL 'AUTOCRAT ENGINEERS' database schema
 */

export const DEPARTMENT_MAP: Record<string, string> = {
  "1": "DefaultDepartment",
  "2": "01-Cutting",
  "3": "02-VMC",
  "4": "03-CNC",
  "5": "04-WireCutting",
  "6": "05-Conventional",
  "7": "06-Welding",
  "8": "07-Quality",
  "9": "08-Production Planning",
  "10": "09-Fitting",
  "11": "10-Buffing & Cleaning",
  "12": "11-Logistics",
  "13": "12-Stores",
  "14": "13-Engineering",
  "15": "14-Purchase",
  "16": "15-Marketing",
  "17": "16-Accounts",
  "18": "17-Maintenance",
  "19": "18-Canteen",
  "20": "19-House Keeping",
  "21": "20-Admin",
  "22": "21-Transport",
  "23": "22-HR",
  "24": "Cutting",
  "25": "VMC",
  "26": "CNC",
  "27": "Wire Cutting",
  "28": "Convention",
  "29": "Welding",
  "30": "Quality",
  "31": "PP",
  "32": "Fitting",
  "33": "Buffing & Cleaning",
  "34": "Logistics",
  "35": "Stores",
  "36": "Engineering",
  "37": "Purchase",
  "38": "Marketing",
  "39": "Accounts",
  "40": "Maintenance",
  "41": "Canteen",
  "42": "HK",
  "43": "Transport",
  "44": "HR",
  "45": "182-01-Production Planning",
  "46": "182-02-CNC",
  "47": "182-03-VMC",
  "48": "182-04-TMC",
  "49": "182-05-Traub & Grinding",
  "50": "182-06-Convention",
  "51": "182-07-Cutting",
  "52": "182-08-Fitting",
  "53": "182-09-Quality",
  "54": "182-10-Buffing & Cleaning",
  "55": "182-11-House Keeping",
  "56": "182-12-Maintenance",
  "57": "Logistics",
  "58": "03-CNC",
  "59": "Default",
  "60": "23-Data Entry",
  "61": "14-Operations",
  "62": "Security",
  "63": "Laser Cutting",
  "64": "263-04-CNC",
  "65": "Training & Development",
  "66": "23-IT"
};

export const DESIGNATION_MAP: Record<string, string> = {
  "1": "Staff",
  "3": "Operator",
  "4": "Sr Setter",
  "5": "Sr Operator",
  "6": "Setter",
  "7": "Programmer",
  "8": "Welder",
  "9": "Helper",
  "10": "Sr Quality Engineer",
  "11": "Quality Engineer",
  "12": "IMS-MR",
  "13": "Production Engineer",
  "14": "Production Coordinator",
  "15": "Production Manager",
  "16": "Sr Fitter",
  "17": "Fitter",
  "18": "Buffer",
  "19": "Cleaner",
  "20": "Sr Executive Logistics",
  "21": "Packer",
  "22": "Executive Logistics",
  "23": "Stores Executive",
  "24": "CAD Engineer",
  "25": "Purchase Manager",
  "26": "Purchase Executive",
  "27": "Marketing Executive",
  "28": "Manager Accounts and Finance",
  "29": "Assistant Accountant",
  "30": "Sr Maintenance Engineer",
  "31": "Maintenance Engineer",
  "32": "Cook",
  "34": "Driver",
  "35": "HR Executive",
  "39": "Cylindrical Grinding",
  "42": "Data Entry",
  "46": "Customer Service",
  "51": "Junior Quality Inspector",
  "52": "Civil Engineer",
  "53": "Civil Engineer",
  "55": "Trainee Operator",
  "56": "House Keeping",
  "58": "Operations Head",
  "59": "Operations Head",
  "60": "Semi Setter",
  "61": "Admin Coordinator",
  "62": "COO",
  "63": "COO",
  "64": "CFO",
  "65": "CFO",
  "66": "Store Incharge",
  "67": "Security",
  "69": "Sr Account Executive",
  "71": "Recruitment Executive",
  "74": "Purchase Engineer",
  "75": "Site Supervisor",
  "76": "CTOO",
  "77": "Laser Cutting Operator",
  "78": "Accountant",
  "79": "Sr HR Executive",
  "80": "HR Manager",
  "81": "Sr. Production Specialist",
  "82": "SAP Data Analyst",
  "83": "Mechanical Trainer",
  "84": "New Product Development Engineer",
  "85": "Quality Assistant",
  "86": "Wire Cut Programmer",
  "87": "VMC Programmer",
  "88": "Production In-charge",
  "89": "Accounts Executive",
  "90": "Software Developer Trainee",
  "91": "Senior Technical Operations Lead",
  "92": "Quality Engineer Trainee"
};

/**
 * Resolves raw department ID (e.g. "23", "50", 17) to a human-readable department name
 */
export function resolveDepartmentName(dept: any): string {
  if (dept === null || dept === undefined) return 'General';
  const raw = String(dept).trim();
  if (!raw || raw.toLowerCase() === 'nan' || raw === '0') return 'General';
  if (raw === 'ALL') return 'ALL';

  // Check direct ID match (e.g. "23" -> "22-HR", "66" -> "23-IT")
  if (DEPARTMENT_MAP[raw]) {
    return DEPARTMENT_MAP[raw];
  }

  // Handle float strings like "23.0"
  const integerPart = raw.split('.')[0];
  if (DEPARTMENT_MAP[integerPart]) {
    return DEPARTMENT_MAP[integerPart];
  }

  // Already a formatted string
  return raw;
}

/**
 * Resolves raw designation ID (e.g. "28.0", "3") to a human-readable title
 */
export function resolveDesignationTitle(desig: any): string {
  if (desig === null || desig === undefined) return 'Staff';
  const raw = String(desig).trim();
  if (!raw || raw.toLowerCase() === 'nan' || raw === '0') return 'Staff';

  if (DESIGNATION_MAP[raw]) {
    return DESIGNATION_MAP[raw];
  }

  const integerPart = raw.split('.')[0];
  if (DESIGNATION_MAP[integerPart]) {
    return DESIGNATION_MAP[integerPart];
  }

  return raw;
}

/**
 * Human-readable label for dropdowns and badges
 */
export function formatDepartmentLabel(dept: any): string {
  if (!dept || dept === 'ALL' || dept === 'all') return 'All Departments';
  return resolveDepartmentName(dept);
}

/**
 * Natural Alphanumeric Sorting for Department Lists
 */
export function sortDepartments(departments: string[]): string[] {
  const depts = departments.filter(d => d && d !== 'ALL' && d !== 'all');
  const unique = Array.from(new Set(depts));
  return unique.sort((a, b) => {
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  });
}
