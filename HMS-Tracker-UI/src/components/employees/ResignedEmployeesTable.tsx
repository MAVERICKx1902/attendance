import React, { useState, useMemo } from 'react';
import { Search, Filter, UserMinus, Building2, Briefcase, Calendar, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { resolveDepartmentName, formatDepartmentLabel, sortDepartments } from '../../utils/departmentMaster';

interface Employee {
  emp_id: string;
  emp_code?: string;
  emp_name: string;
  department?: string;
  designation?: string;
  doj?: string;
  status?: string;
}

interface ResignedEmployeesTableProps {
  employees: Employee[];
  attendanceLogs?: any[];
  onSelectEmployee?: (emp: Employee) => void;
}

// Module-level cache to keep resigned employee records instantly available between tab switches
let globalCachedResigned: Employee[] = [];

export function ResignedEmployeesTable({ employees, attendanceLogs = [], onSelectEmployee }: ResignedEmployeesTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const [fetchedResigned, setFetchedResigned] = useState<Employee[]>(globalCachedResigned);
  const [isLoading, setIsLoading] = useState(false);

  // Filter only resigned employees from props
  const propResignedList = useMemo(() => {
    const filtered = (employees || []).filter(e => {
      const s = String(e.status || '').trim().toLowerCase();
      return s === 'resigned' || s === '0' || s === 'false';
    });
    if (filtered.length > 0) {
      globalCachedResigned = filtered;
    }
    return filtered;
  }, [employees]);

  // Fallback: If prop list has no resigned employees and no cache, fetch directly from backend API
  React.useEffect(() => {
    if (propResignedList.length === 0 && globalCachedResigned.length === 0) {
      setIsLoading(true);
      fetch('/api/employees?status=Resigned')
        .then(r => (r.ok ? r.json() : null))
        .then(data => {
          if (data && data.employees && data.employees.length > 0) {
            globalCachedResigned = data.employees;
            setFetchedResigned(data.employees);
          } else {
            fetch('/processed_hr_data.json')
              .then(r => (r.ok ? r.json() : null))
              .then(fd => {
                if (fd && fd.employees) {
                  const rList = fd.employees.filter((e: any) => e.status === 'Resigned');
                  globalCachedResigned = rList;
                  setFetchedResigned(rList);
                }
              });
          }
        })
        .catch(() => {
          fetch('/processed_hr_data.json')
            .then(r => (r.ok ? r.json() : null))
            .then(fd => {
              if (fd && fd.employees) {
                const rList = fd.employees.filter((e: any) => e.status === 'Resigned');
                globalCachedResigned = rList;
                setFetchedResigned(rList);
              }
            });
        })
        .finally(() => setIsLoading(false));
    }
  }, [propResignedList.length]);

  const resignedList = propResignedList.length > 0 
    ? propResignedList 
    : (fetchedResigned.length > 0 ? fetchedResigned : globalCachedResigned);

  // Index last recorded date for each employee (if any logs exist)
  const lastRecordedMap = useMemo(() => {
    const map = new Map<string, string>();
    (attendanceLogs || []).forEach((l: any) => {
      if (l.date && l.emp_id) {
        const id = String(l.emp_id);
        const cur = map.get(id);
        if (!cur || l.date > cur) map.set(id, l.date);
      }
    });
    return map;
  }, [attendanceLogs]);

  // Extract unique departments for dropdown
  const departments = useMemo(() => {
    const set = new Set<string>();
    resignedList.forEach(e => {
      const d = resolveDepartmentName(e.department);
      if (d && d !== 'ALL' && d !== 'all') set.add(d);
    });
    return sortDepartments(Array.from(set));
  }, [resignedList]);

  // Filter by search term & department
  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return resignedList.filter(e => {
      const matchSearch = !term ||
        e.emp_name.toLowerCase().includes(term) ||
        String(e.emp_id).toLowerCase().includes(term) ||
        (e.emp_code && String(e.emp_code).toLowerCase().includes(term)) ||
        (e.department && e.department.toLowerCase().includes(term)) ||
        (e.designation && e.designation.toLowerCase().includes(term));

      const matchDept = selectedDept === 'all' || 
        e.department === selectedDept || 
        resolveDepartmentName(e.department) === resolveDepartmentName(selectedDept);
      return matchSearch && matchDept;
    });
  }, [resignedList, searchTerm, selectedDept]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const handleExportCSV = () => {
    const headers = ['Employee ID', 'Employee Code', 'Employee Name', 'Department', 'Designation', 'DOJ', 'Status', 'Last Log Date'];
    const rows = filtered.map(e => [
      `"${e.emp_id}"`,
      `"${e.emp_code || e.emp_id}"`,
      `"${e.emp_name.replace(/"/g, '""')}"`,
      `"${e.department || 'General'}"`,
      `"${e.designation || 'Staff'}"`,
      `"${e.doj || ''}"`,
      `"Resigned"`,
      `"${lastRecordedMap.get(String(e.emp_id)) || lastRecordedMap.get(String(e.emp_code || '')) || 'N/A'}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Resigned_Employees_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-rose-50 via-white to-rose-50/50 dark:from-rose-950/30 dark:via-[#111726] dark:to-[#111726] border border-rose-200/80 dark:border-rose-500/20 rounded-2xl p-5 shadow-sm dark:shadow-xl backdrop-blur-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-500 dark:text-rose-400 shadow-inner">
              <UserMinus className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Resigned Employees Directory</h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30">
                  {resignedList.length} Total
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Historical records of separated personnel excluded from active attendance rosters.
              </p>
            </div>
          </div>

          <button
            onClick={handleExportCSV}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 dark:bg-[#161d2f] dark:hover:bg-[#1d263b] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-white/10 text-xs font-semibold flex items-center gap-2 transition-all shadow-xs cursor-pointer"
          >
            <Download className="w-4 h-4 text-rose-500 dark:text-rose-400" /> Export CSV ({filtered.length})
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-white/10 p-3 rounded-2xl shadow-sm dark:shadow-md backdrop-blur-md">
        <div className="flex items-center gap-2.5 w-full sm:w-auto flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, ID, department..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            />
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
          <div className="flex items-center gap-2 bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-xl px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedDept}
              onChange={(e) => {
                setSelectedDept(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent border-none text-xs text-slate-800 dark:text-white focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-white dark:bg-[#161d2f] text-slate-800 dark:text-white">All Departments ({departments.length})</option>
              {departments.map(d => (
                <option key={d} value={d} className="bg-white dark:bg-[#161d2f] text-slate-800 dark:text-white">{formatDepartmentLabel(d)}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span>Show:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-slate-50 dark:bg-[#161d2f] border border-slate-200/80 dark:border-white/10 rounded-xl px-2 py-1.5 text-xs text-slate-800 dark:text-white focus:outline-none cursor-pointer"
            >
              <option value={25} className="bg-white dark:bg-[#161d2f] text-slate-800 dark:text-white">25</option>
              <option value={50} className="bg-white dark:bg-[#161d2f] text-slate-800 dark:text-white">50</option>
              <option value={100} className="bg-white dark:bg-[#161d2f] text-slate-800 dark:text-white">100</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-white/10 rounded-2xl shadow-sm dark:shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs text-slate-700 dark:text-slate-300">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-white/10 bg-slate-100 dark:bg-[#161d2f] text-slate-600 dark:text-slate-400 uppercase tracking-wider font-semibold text-[10px]">
                <th className="py-3 px-4">Emp ID</th>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Employee Name</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4">DOJ</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Last Active Log</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 font-medium">
                    No resigned employees found matching your criteria.
                  </td>
                </tr>
              ) : (
                paginated.map((emp) => {
                  const lastLog = lastRecordedMap.get(String(emp.emp_id)) || lastRecordedMap.get(String(emp.emp_code || '')) || '—';
                  return (
                    <tr
                      key={emp.emp_id}
                      onClick={() => onSelectEmployee && onSelectEmployee(emp)}
                      className="hover:bg-slate-100/70 dark:hover:bg-white/[0.04] transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-rose-500 dark:text-rose-400">{emp.emp_id}</td>
                      <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400">{emp.emp_code || '—'}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                        {emp.emp_name}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          <span>{resolveDepartmentName(emp.department || 'General')}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-slate-400">
                        <div className="flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                          <span>{emp.designation || 'Staff'}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{emp.doj || '—'}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30">
                          Resigned
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-slate-500 dark:text-slate-400 text-[11px]">
                        {lastLog}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-3 border-t border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-[#111726] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div>
            Showing <span className="text-slate-900 dark:text-white font-medium">{filtered.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}</span> to{' '}
            <span className="text-slate-900 dark:text-white font-medium">{Math.min(currentPage * pageSize, filtered.length)}</span> of{' '}
            <span className="text-slate-900 dark:text-white font-medium">{filtered.length}</span> resigned employees
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="p-1.5 rounded-lg bg-white hover:bg-slate-100 dark:bg-[#161d2f] dark:hover:bg-[#1d263b] border border-slate-200/80 dark:border-white/10 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="p-1.5 rounded-lg bg-white hover:bg-slate-100 dark:bg-[#161d2f] dark:hover:bg-[#1d263b] border border-slate-200/80 dark:border-white/10 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResignedEmployeesTable;
