import * as fs from 'fs';
import * as path from 'path';
import ExcelJS from 'exceljs';

import * as fs from 'fs';
import * as path from 'path';
import ExcelJS from 'exceljs';

const CANDIDATE_PATHS = [
    path.join(process.cwd(), 'public', 'Latest_Employee.dump_18-09-2026.xlsx'),
    path.join(process.cwd(), '..', 'Latest_Employee.dump_18-09-2026.xlsx'),
    path.join(process.cwd(), '..', 'docs', 'resources', 'Latest_Employee.dump_18-09-2026.xlsx'),
    path.join(process.cwd(), 'public', 'Latest_Employee_Dump_18-09-26.xlsx'),
    'D:\\A_WORK\\excel\\OFFICIAL\\Latest_Employee_Dump_18-09-26.xlsx',
    path.join(process.cwd(), 'public', 'HR Database.xlsx')
];

let EXCEL_PATH = CANDIDATE_PATHS.find(p => fs.existsSync(p)) || path.join(process.cwd(), 'public', 'Latest_Employee.dump_18-09-2026.xlsx');
const OUTPUT_PATH = path.join(process.cwd(), 'public', 'processed_hr_data.json');

function parseDateStrict(val: any): string | null {
    if (!val) return null;
    if (val instanceof Date) {
        if (!isNaN(val.getTime())) {
            const y = val.getFullYear();
            const m = String(val.getMonth() + 1).padStart(2, '0');
            const day = String(val.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        }
        return null;
    }
    const num = Number(val);
    if (!isNaN(num) && num > 30000 && num < 60000) {
        const d = new Date(Math.round((num - 25569) * 86400 * 1000));
        if (!isNaN(d.getTime())) {
            return d.toISOString().slice(0, 10);
        }
    }
    const str = String(val).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
    const dmMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (dmMatch) {
        const day = dmMatch[1].padStart(2, '0');
        const month = dmMatch[2].padStart(2, '0');
        const year = dmMatch[3];
        return `${year}-${month}-${day}`;
    }
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }
    return null;
}

async function convertExcelToJson() {
    console.log(`Starting conversion of ${EXCEL_PATH}...`);
    if (!fs.existsSync(EXCEL_PATH)) {
        console.error(`ERROR: File not found at ${EXCEL_PATH}`);
        process.exit(1);
    }

    const workbook = new ExcelJS.Workbook();
    console.log("Loading Excel file into memory...");
    await workbook.xlsx.readFile(EXCEL_PATH);

    const finalData = {
        employees: [] as any[],
        departments: [] as any[],
        designations: [] as any[],
        leaveBalances: [] as any[],
        attendanceLogs: [] as any[]
    };

    // 1. Employees (with Status: Working vs. Resigned)
    console.log("Extracting Employees...");
    const empSheet = workbook.getWorksheet('Employees') || workbook.worksheets.find(w => w.name.toLowerCase().replace(/\s+/g, '') === 'employees');
    if (empSheet) {
        let idCol = 1, nameCol = 2, codeCol = 3, deptCol = 8, desigCol = 9, dojCol = 11, statusCol = 17;
        const headerRow = empSheet.getRow(1);
        headerRow.eachCell((cell, colNumber) => {
            const val = String(cell.value || '').toLowerCase().replace(/[^a-z]/g, '');
            if (val === 'employeeid') idCol = colNumber;
            else if (val === 'employeename') nameCol = colNumber;
            else if (val === 'employeecode') codeCol = colNumber;
            else if (val === 'departmentid') deptCol = colNumber;
            else if (val === 'designation') desigCol = colNumber;
            else if (val === 'doj') dojCol = colNumber;
            else if (val === 'status') statusCol = colNumber;
        });

        empSheet.eachRow((row, rowNumber) => {
            if (rowNumber === 1) return;
            const empId = String(row.getCell(idCol).text || row.getCell(idCol).value || '').trim();
            const empName = String(row.getCell(nameCol).text || row.getCell(nameCol).value || '').trim();
            // Filter invalid rows lacking numeric id
            if (!empId || empId === 'null' || empId === 'undefined' || !/^\d+$/.test(empId)) return;
            
            const rawStatus = String(row.getCell(statusCol).text || row.getCell(statusCol).value || '').trim();
            const status = (rawStatus === 'Resigned' || rawStatus === '0') ? 'Resigned' : 'Working';

            finalData.employees.push({
                emp_id: empId,
                emp_code: String(row.getCell(codeCol).text || row.getCell(codeCol).value || empId).trim(),
                emp_name: empName || `Emp #${empId}`,
                department: String(row.getCell(deptCol).text || 'General').trim(),
                designation: String(row.getCell(desigCol).text || 'Staff').trim(),
                doj: parseDateStrict(row.getCell(dojCol).value),
                status: status
            });
        });
        console.log(`Successfully extracted ${finalData.employees.length} employees.`);
    }

    // 2. Leave Balances
    console.log("Extracting Leave Balances...");
    const leaveSheet = workbook.getWorksheet('LeaveBalances') || 
                       workbook.getWorksheet('EmployeeLeave Balance') || 
                       workbook.worksheets.find(w => w.name.toLowerCase().replace(/\s+/g, '').includes('leave'));
    if (leaveSheet) {
        leaveSheet.eachRow((row, rowNumber) => {
            if (rowNumber === 1) return;
            const empId = String(row.getCell(1).text || row.getCell(1).value || '').trim();
            if (!empId || empId === 'null' || !/^\d+$/.test(empId)) return;
            
            finalData.leaveBalances.push({
                emp_id: empId,
                pl_total: Number(row.getCell(2).value) || 0,
                pl_remaining: Number(row.getCell(3).value) || 0,
                cl_total: Number(row.getCell(4).value) || 0,
                cl_remaining: Number(row.getCell(5).value) || 0,
                sl_total: Number(row.getCell(6).value) || 0,
                sl_remaining: Number(row.getCell(7).value) || 0,
            });
        });
    }

    // 3. Attendance Logs (up to September 18, 2026)
    console.log("Extracting Attendance Logs...");
    const attSheet = workbook.getWorksheet('Attendance Logs') || 
                     workbook.getWorksheet('AttendanceLogs') || 
                     workbook.worksheets.find(w => w.name.toLowerCase().replace(/\s+/g, '') === 'attendancelogs');
    if (attSheet) {
        let idCol = 3, dateCol = 2, inCol = 4, outCol = 6, durCol = 8, statusCol = 30;
        
        const headerRow = attSheet.getRow(1);
        headerRow.eachCell((cell, colNumber) => {
            const val = String(cell.value || '').toLowerCase().replace(/[^a-z]/g, '');
            if (val.includes('employeeid')) idCol = colNumber;
            else if (val === 'attendancedate' || val === 'date') dateCol = colNumber;
            else if (val === 'intime') inCol = colNumber;
            else if (val === 'outtime') outCol = colNumber;
            else if (val === 'status' || val === 'detailedstatus') statusCol = colNumber;
            else if (val === 'duration') durCol = colNumber;
        });

        console.log(`Detected exact columns: EmpID(${idCol}), Date(${dateCol}), Status(${statusCol})`);

        attSheet.eachRow((row, rowNumber) => {
            if (rowNumber === 1) return;
            
            const empId = String(row.getCell(idCol).text || row.getCell(idCol).value || '').trim();
            const rawDate = row.getCell(dateCol).value;
            
            if (!empId || empId === 'null' || empId === 'undefined' || !rawDate) return;
            
            const attDateStr = parseDateStrict(rawDate);
            if (!attDateStr) return;

            finalData.attendanceLogs.push({
                emp_id: empId,
                date: attDateStr,
                in_time: String(row.getCell(inCol).text || ''),
                out_time: String(row.getCell(outCol).text || ''),
                duration: String(row.getCell(durCol).text || ''),
                detailed_status_code: String(row.getCell(statusCol).text || ''),
                status: String(row.getCell(statusCol).text || ''),
            });
        });
        
        console.log(`Successfully extracted ${finalData.attendanceLogs.length} attendance logs!`);
    } else {
        console.error("Attendance Logs sheet not found! Extraction failed.");
    }

    // Write to JSON
    console.log(`Saving payload to ${OUTPUT_PATH}...`);
    fs.writeFileSync(OUTPUT_PATH, JSON.stringify(finalData, null, 2));
    console.log("DONE! The React Dashboard can now instantly fetch this JSON file.");
}

convertExcelToJson().catch(err => console.error("Fatal Error:", err));
