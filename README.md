<p align="center">
  <img src="logo.png" alt="AutoCrat Engineers Logo" width="340" />
</p>

<h1 align="center">Attendance & Leave Management System (AMS-AE)</h1>

<p align="center">
  <strong>Enterprise-Grade Employee Attendance Matrix, Priority Leave Engine & Payroll Processing Platform</strong>
</p>

> **This repository contains the full Attendance Management System.** Includes the React 18 + Vite desktop frontend, Python attendance processor engine, PostgreSQL database schema with live RPC sync, PyWebView desktop application wrapper, and multi-sheet Excel report exporter.

<p align="center">
  <a href="#"><img src="https://img.shields.io/badge/Version-V1.1-blue?style=for-the-badge" alt="Version" /></a>
  <a href="#"><img src="https://img.shields.io/badge/Status-Active_Development-brightgreen?style=for-the-badge" alt="Status" /></a>
  <a href="#"><img src="https://img.shields.io/badge/License-Proprietary-red?style=for-the-badge" alt="License" /></a>
  <a href="#"><img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=white" alt="React" /></a>
  <a href="#"><img src="https://img.shields.io/badge/Python-3.11-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" /></a>
  <a href="#"><img src="https://img.shields.io/badge/PostgreSQL-18-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" /></a>
  <a href="#"><img src="https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" /></a>
</p>

---

## Table of Contents

- [ ] [About the Project](#about-the-project)
- [ ] [Key Features](#key-features)
- [ ] [Architecture](#architecture)
- [ ] [Tech Stack](#tech-stack)
- [ ] [Project Structure](#project-structure)
- [ ] [REST API Suite &amp; Endpoints](#rest-api-suite--endpoints)
- [ ] [Getting Started](#getting-started)
- [ ] [Attendance Logic &amp; Business Rules](#attendance-logic--business-rules)
- [ ] [Database Schema](#database-schema)
- [ ] [Excel Export Engine](#excel-export-engine)
- [ ] [Security &amp; RBAC](#security--rbac)
- [ ] [Documentation](#documentation)
- [ ] [Git Workflow](#git-workflow)
- [ ] [Versioning &amp; Recent Changes](#versioning--recent-changes)
- [ ] [Authors &amp; Maintainers](#authors--maintainers)
- [ ] [License &amp; Copyright](#license--copyright)

---

## About the Project

### Problem Statement

Modern industrial and enterprise HR departments process massive biometric raw punch logs monthly across hundreds or thousands of staff. Manual Excel manipulations often lead to errors when computing fractional day classifications ($1/2\text{P}$ and $3/4\text{P}$ based on shift durations), enforcing leave deduction priorities ($\text{PL} \rightarrow \text{CL} \rightarrow \text{SL} \rightarrow \text{LWP}$), and strictly handling employee joining dates (DOJ) across multi-month payroll windows.

### Our Solution

The **Attendance & Leave Management System (AMS-AE)** is an automated, real-time desktop & browser application engineered to streamline the entire workforce attendance lifecycle:

- **Fast Biometric Log Engine**: Parses and categorises 25,000+ raw punch records in milliseconds.
- **Multi-Month Segregated Calendar**: Dedicated individual employee view with month-by-month log segregation from **January 2026 through September 2026** with `<` and `>` arrow controls and dropdown navigation.
- **Universal Date of Joining (DOJ) Guard**: Dates prior to an employee's joining date display as muted `'-'` badges without unassigned absence penalties or leave consumption.
- **Automated Priority Leave Deduction**: Auto-deducts unassigned absences from available leave quotas following strict company policy: Privilege Leave ($\text{PL}$) $\rightarrow$ Casual Leave ($\text{CL}$) $\rightarrow$ Sick Leave ($\text{SL}$) $\rightarrow$ Leave Without Pay ($\text{LWP}$).
- **Hybrid Desktop & Cloud Architecture**: Functions as a standalone desktop app via **PyWebView** + **PostgreSQL**, with offline browser support using **SheetJS**.

> _Built by engineers, for HR & Management — designed for speed, visual clarity, and flawless compliance at scale._

---

## Key Features

| Module                                             | Description                                                                                                                                                                                                                |
| :------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Enterprise Attendance Dashboard**          | Real-time workforce KPIs, total employees, monthly present/absent counts, leave distribution charts, and quick search filters.                                                                                             |
| **Multi-Month Segregated Calendar**          | Individual employee modal with interactive `<` and `>` month navigation and dropdown selector spanning **January 2026 to September 2026**.                                                                       |
| **Daily Attendance Matrix**                  | Complete grid view mapping all employees across all dates of the month with status badges (`P`, `3/4P`, `1/2P`, `A`, `PL`, `CL`, `SL`, `WO`, `H`, `-`).                                                |
| **Working Hours Engine**                     | Automated hours calculator evaluating duration:$\ge 8\text{h} \rightarrow \mathbf{P}$, $\ge 5\text{h} \rightarrow \mathbf{3/4P}$, $\ge 4\text{h} \rightarrow \mathbf{1/2P}$, $< 4\text{h} \rightarrow \mathbf{A}$. |
| **Priority Leave Deduction Chain**           | Auto-deduction cascade deducting absences against balance:$\text{PL} \rightarrow \text{CL} \rightarrow \text{SL} \rightarrow \text{LWP}$.                                                                                |
| **Universal Date of Joining (DOJ) Watchdog** | Enforces$d < \text{DOJ}$ pre-joining safety rules; pre-joining dates render as muted `'-'` badges without penalty.                                                                                                     |
| **Department Relational Mapping**            | Relational join mapping `DepartmentId` in Employees sheet/table to `DepartmentName` in Departments sheet/table.                                                                                                        |
| **Manual Leave Logging & Overrides**         | Modal interface to add explicit leave entries ($\text{PL}$, $\text{CL}$, $\text{SL}$) for an employee with automatic quota recalculation.                                                                            |
| **Multi-Sheet Excel Exporter**               | Generates 5-sheet compliant workbook:`Monthly_BasicReportForEmployee`, `Attendance Export logs`, `Leave Summary`, `File format to upload`, `Leave rules`.                                                        |
| **PostgreSQL & PyWebView Bridge**            | Dual execution mode: desktop application bound to PostgreSQL database via PyWebView RPC, with Web UI fallback.                                                                                                             |
| **Granular RBAC**                            | Role-Based Access Control supporting**Admin**, **HR**, **Manager**, **Viewer**, and **Employee** roles.                                                                                      |
| **Helical Water Design System**              | Premium glassmorphism dark-mode UI powered by Framer Motion, Tailwind CSS, and custom ambient backgrounds.                                                                                                                 |

---

## Architecture

The system follows a **clean, layered hybrid architecture** supporting both native desktop execution and web deployment:

```
┌──────────────────────────────────────────────────────────────────┐
│                      PRESENTATION LAYER                          │
│        React 18 + Vite + Tailwind CSS + Framer Motion (PWA)      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────┐  │
│  │Dashboard │ │ Employee │ │ Attendance│ │  Leave   │ │ Export │  │
│  │ Metrics  │ │  Modal   │ │   Matrix │ │ Summary  │ │ Engine │  │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘ └───┬────┘  │
├───────┼────────────┼────────────┼────────────┼───────────┼───────┤
│                     BUSINESS LOGIC LAYER                         │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  Attendance Processor — Hours Classifier (P, 3/4P, 1/2P, A)│  │
│  │  Leave Deductor       — Priority Chain (PL -> CL -> SL)   │  │
│  │  DOJ Guard            — Pre-joining Date Shield (d < DOJ)   │  │
│  │  Department Mapper    — Dept ID -> Dept Name Resolution    │  │
│  └────────────────────────────┬───────────────────────────────┘  │
├───────────────────────────────┼──────────────────────────────────┤
│                    DATA-ACCESS LAYER                             │
│  ┌────────────────────────────┴───────────────────────────────┐  │
│  │  PyWebView API  → PostgreSQL RPC & Python Backend Engine   │  │
│  │  SheetJS Engine → Client-Side Excel Import/Export Fallback │  │
│  └────────────────────────────┬───────────────────────────────┘  │
└───────────────────────────────┼──────────────────────────────────┘
                                │  IPC / RPC / DB Connection
                                ▼
                    ┌───────────────────────────┐
                    │ PostgreSQL Database (v15+)│
                    │   or HR Database.xlsx     │
                    └───────────────────────────┘
```

---

## Tech Stack

| Category                       | Technology                    | Purpose                                                          |
| :----------------------------- | :---------------------------- | :--------------------------------------------------------------- |
| **Frontend Framework**   | React 18, Vite 5              | Fast component rendering and lightning HMR                       |
| **Styling & UI**         | Tailwind CSS, Framer Motion   | Modern glassmorphic UI and smooth micro-animations               |
| **Icons**                | Lucide React                  | Clean, scalable UI icon set                                      |
| **Desktop Wrapper**      | PyWebView                     | Lightweight Python native desktop application frame              |
| **Backend / Processing** | Python 3.11, Pandas, OpenPyXL | High-speed attendance calculation and Excel generation           |
| **Database**             | PostgreSQL 15+                | Relational storage for employees, punch logs, and leave balances |
| **Browser Parser**       | SheetJS (XLSX)                | Standalone client-side Excel processing fallback                 |
| **Deployment**           | PyInstaller, Capacitor        | Windows executable packaging & cross-platform deployment         |

---

## Project Structure

```
attendance/
├── README.md                           # Master project documentation
├── export_month_to_calculations.py     # Standalone PostgreSQL to 5-Sheet Calculations.xlsx exporter
├── requirements.txt                    # Python dependencies
├── run_dev.bat                         # Development launcher batch file
├── run_windows.bat                     # Windows application runner
│
├── backend/                            # Python Backend Services & APIs
│   ├── api/                            # Production REST API Suite (v1.1)
│   │   ├── server.py                   # Flask REST API server (port 5001)
│   │   ├── db.py                       # Threaded PostgreSQL connection pool manager
│   │   └── attendance_routes.py        # REST endpoints (health, months, matrix, employees, export)
│   ├── app.py                          # PyWebView desktop entry point & Python RPC API
│   ├── attendance_processor.py         # Standalone attendance & leave deduction engine
│   └── database.py                     # Legacy database interface
│
├── docs/                               # System architecture, API docs & generated diagrams
│   ├── API_DOCUMENTATION.md            # Comprehensive REST API reference & schemas
│   └── ANTIGRAVITY_GUIDE.md            # System developer guide
│
└── HMS-Tracker-UI/                     # React 18 + TypeScript + Vite Web Application
    ├── index.html                      # App HTML entry point
    ├── vite.config.ts                  # Vite bundler configuration
    ├── package.json                    # Frontend dependencies (v1.1.0)
    └── src/
        ├── App.tsx                     # Core dashboard view, Global Command Search (Ctrl+K)
        ├── components/
        │   ├── attendance/             # LegacyMatrix, DailyAttendanceMatrix, EmployeeDetailModal
        │   ├── shared/                 # MonthNavigator, DayNightSwitch, Water Backgrounds
        │   └── dashboard/              # KPI cards & department summary tables
        ├── store/
        │   └── AttendanceStore.tsx     # Context & IndexedDB persistence state manager
        └── utils/
            ├── attendanceLogic.ts      # Biometric status classification & DOJ guards
            └── dateUtils.ts            # Calendar date string normalization
```

---

## REST API Suite & Endpoints

Version 1.1 features a high-performance REST API running on **http://localhost:5001**, backed by PostgreSQL 18:

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Live heartbeat checking database pool status (`🟢 DB Connected`). |
| `GET` | `/api/months` | Discovers all available data months (`2026-01` to `2026-09`) with record counts. |
| `GET` | `/api/attendance?month=YYYY-MM` | **Core Engine**: Pre-calculates the complete attendance matrix, leave waterfall, and KPI metrics in ~50ms. |
| `GET` | `/api/employees` | Fast directory of all 620 employees powering the **Global Command Search (`Ctrl + K`)**. |
| `GET` | `/api/export-calculations?month=YYYY-MM` | Generates and streams a downloadable 5-sheet `Calculations_<YYYY_MM>.xlsx` file directly from PostgreSQL in ~2s. |

---

## Getting Started

### Prerequisites

| Requirement          | Recommended Version                         |
| :------------------- | :------------------------------------------ |
| **Node.js**          | v18.0.0 or higher                           |
| **Python**           | v3.10 or higher                             |
| **PostgreSQL**       | v15.0 to v18.0 (Database: `AUTOCRAT ENGINEERS`) |

### Installation

**1. Clone the repository:**

```bash
git clone https://github.com/AutoCrat-Engineers/attendance.git
cd attendance
```

**2. Install Frontend Dependencies:**

```bash
cd HMS-Tracker-UI
npm install
```

**3. Install Python Dependencies:**

```bash
cd ..
pip install -r requirements.txt
```

### Running the Application

To run the application with full live PostgreSQL integration:

#### 1. Start the Backend API Server:

```bash
python backend/api/server.py
```
*API will start listening at **http://localhost:5001**.*

#### 2. Start the Frontend Application:

```bash
cd HMS-Tracker-UI
npm run dev
```
*The UI will start at **http://localhost:5173** and automatically connect to the live PostgreSQL database.*

---

## Attendance Logic & Business Rules

### 1. Working Hours Classification Rules

Attendance status for any given date is calculated based on total logged duration (In Time to Out Time):

$$
\text{Status} = \begin{cases} 
\mathbf{P} & \text{if } \text{Duration} \ge 8.0 \text{ hours} \\
\mathbf{3/4P} & \text{if } 5.0 \le \text{Duration} < 8.0 \text{ hours} \\
\mathbf{1/2P} & \text{if } 4.5 \le \text{Duration} < 5.0 \text{ hours} \\
\mathbf{A} & \text{if } \text{Duration} < 4.5 \text{ hours or missing punch}
\end{cases}
$$

### 2. Status Badge Legend

| Status                          |   Code   | Meaning                                | Value / Weight |
| :------------------------------ | :------: | :------------------------------------- | :------------: |
| **Full Present**          |  `P`  | Full Day Worked ($\ge 8\text{h}$)    |    `1.0`    |
| **Three-Quarter Present** | `3/4P` | Partial Day Worked ($\ge 5\text{h}$) |    `0.75`    |
| **Half Present**          | `1/2P` | Half Day Worked ($\ge 4\text{h}$)    |    `0.5`    |
| **Absent**                |  `A`  | Unexcused Absence / Short Hours        |    `0.0`    |
| **Privilege Leave**       |  `PL`  | Approved Paid Privilege Leave          |    `1.0`    |
| **Casual Leave**          |  `CL`  | Approved Casual Leave                  |    `1.0`    |
| **Sick Leave**            |  `SL`  | Approved Sick Leave                    |    `1.0`    |
| **Leave Without Pay**     | `LWP` | Unapproved Leave / Exhausted Balance   |    `0.0`    |
| **Week Off**              |  `WO`  | Scheduled Weekly Off (Sunday)          |    `1.0`    |
| **Holiday**               |  `H`  | Public / Company Holiday               |    `1.0`    |
| **Pre-DOJ Date**          |  `-`  | Date prior to Employee Date of Joining |    `0.0`    |

### 3. Priority Leave Deduction Chain

When an unassigned absence ($\mathbf{A}$ or $\mathbf{1/2P}$) occurs, the leave engine auto-deducts from the employee's available quotas in this strict sequence:

$$
\text{Unassigned Absence} \longrightarrow \mathbf{PL} \longrightarrow \mathbf{CL} \longrightarrow \mathbf{SL} \longrightarrow \mathbf{LWP}
$$

1. **Privilege Leave ($\mathbf{PL}$)**: Deducted first if balance $> 0$.
2. **Casual Leave ($\mathbf{CL}$)**: Deducted next if $\mathbf{PL}$ balance is exhausted.
3. **Sick Leave ($\mathbf{SL}$)**: Deducted next if $\mathbf{CL}$ balance is exhausted.
4. **Leave Without Pay ($\mathbf{LWP}$)**: Applied if all leave balances are fully exhausted.

### 4. Date of Joining (DOJ) Safety Guard

- For any date $d < \text{DOJ}$ (where $d$ is the attendance log date and $\text{DOJ}$ is the employee's Date of Joining):
  - Status is displayed as a muted `'-'` badge.
  - Zero leave is deducted.
  - Zero absence penalties are incurred.

---

## Database Schema

The system utilizes a relational PostgreSQL schema defined in [`schema.sql`](schema.sql):

- **`departments`**: `department_id` (PK), `department_name`.
- **`employees`**: `emp_id` (PK), `emp_name`, `department_id` (FK), `doj`, `status`.
- **`attendance_logs`**: `log_id` (PK), `emp_id` (FK), `punch_date`, `in_time`, `out_time`, `duration`, `status`.
- **`daily_attendance`**: Aggregated daily matrix entries per employee.
- **`leave_records`**: Manual and auto-deducted leave applications (`leave_type`, `leave_value`, `start_date`, `end_date`).
- **`leave_balances`**: Allocated, used, and remaining balances for $\text{PL}$, $\text{CL}$, $\text{SL}$.
- **`users`**: System login credentials with role-based access control.

---

## Excel Export Engine

The exporter generates a standardized 5-sheet workbook:

1. **`Monthly_BasicReportForEmployee`**: Matrix summary table of monthly present days, half days, leave usages, and net payable days.
2. **`Attendance Export logs`**: Complete raw daily punch log details (`In Time`, `Out Time`, `Duration`, calculated `Status`).
3. **`Leave Summary`**: Breakdown of opening balance, used leave, and closing balance per employee.
4. **`File format to upload`**: Pre-formatted layout required for biometric device re-uploading.
5. **`Leave rules`**: Company leave policy and entitlement reference sheet.

---

## Security & RBAC

The system enforces Role-Based Access Control (RBAC) across 5 access tiers:

| Role               | Access Level | Permissions                                                              |
| :----------------- | :----------: | :----------------------------------------------------------------------- |
| **Admin**    |   Level 5   | Full system configuration, database sync, user creation, override rights |
| **HR**       |   Level 4   | Attendance management, leave approvals, manual log entry, Excel export   |
| **Manager**  |   Level 3   | Departmental view, team attendance tracking, leave requests review       |
| **Viewer**   |   Level 2   | Read-only matrix inspection and report viewing                           |
| **Employee** |   Level 1   | Self-attendance viewing and individual calendar inspection               |

---

## Documentation

- [`schema.sql`](schema.sql) — PostgreSQL DDL schema & table structures.
- [`ANTIGRAVITY_GUIDE.md`](ANTIGRAVITY_GUIDE.md) — System setup and workflow guide.
- [`Architecture_Roadmap_with_Flowcharts.pdf`](Architecture_Roadmap_with_Flowcharts.pdf) — Complete architectural specification & flowcharts.

---

## Git Workflow

We follow standard branch conventions for feature implementation and deployment:

```
feature/* → main
```

### Commit Message Convention

```
<type>(<scope>): <description>

# Examples:
feat(modal): implement month navigation arrows and monthly segregation (Jan-Sep 2026)
fix(doj): enforce pre-joining date shield for employee logs
perf(excel): optimize fast multi-sheet workbook exporter
```

---

## Versioning & Recent Changes

### v1.1 — PostgreSQL 18 Live REST Engine, Global Command Search & Calculations Generator Release (2026-09-17)

- **PostgreSQL 18 REST API Suite (`backend/api/`)**:
  - Dedicated threaded connection pool ([`backend/api/db.py`](file:///d:/attendance/attendance/backend/api/db.py)) querying `AUTOCRAT ENGINEERS` on port `5432`.
  - Real-time endpoints: `/api/health`, `/api/months`, `/api/attendance?month=YYYY-MM`, `/api/employees`, and `/api/export-calculations`.
  - Server-side pre-calculated attendance matrix rendering in ~50ms, eliminating browser memory freezing.
- **Global Command Palette (`Ctrl + K`)**:
  - Global spotlight modal allowing users to search by employee name, ID, or department from any view and instantly jump to their detailed profile.
- **Automated Calculations Exporter (`export_month_to_calculations.py` & `/api/export-calculations`)**:
  - Direct SQL-to-Excel engine that extracts any month from PostgreSQL and produces an exact 5-sheet `Calculations_<YYYY_MM>.xlsx` file formatted identically to HR payroll standards in ~2 seconds.
- **Matrix Stability & Refresh Fix**:
  - Prioritized server-side matrix cell values in `LegacyMatrix.tsx` and correctly mapped half-day (`½P`), 3/4-day (`¾P`), weekly off (`WO`), and leave codes (`PL`, `CL`, `SL`).
  - Added authoritative DB state guard to prevent client-side loops from corrupting metrics on page reload.

### v1.0.0 — Multi-Month Segregation & DOJ Guard Release (2026-09-08)

- **Employee Modal Month Navigation**: Embedded `<` and `>` arrow controls and dropdown selector in the employee calendar log modal for seamless month switching (**Jan 2026 – Sep 2026**).
- **Month-by-Month Log Segregation**: Calendar grid filters logs strictly for the active selected month rather than continuous multi-month stacking.
- **Universal DOJ Pre-Joining Shield**: Guaranteed that pre-joining dates ($d < \text{DOJ}$) render as muted `'-'` badges without penalty across all months.
- **PostgreSQL & PyWebView Integration**: Full database integration with fallback browser JSON synchronization.

---

## Authors & Maintainers

<table>
  <tr>
    <td align="center">
      <strong>Mervin Ezekiel V Panikulam</strong><br />
      <sub>Lead Software Engineer & System Architect</sub>
    </td>
    <td align="center">
      <strong>AutoCrat Engineers</strong><br />
      <sub>Engineering & Product Team</sub>
    </td>
  </tr>
</table>

**Organisation:** AutoCrat Engineers
**Lead Developer:** Mervin Ezekiel V Panikulam ([@MAVERICKx1902](https://github.com/MAVERICKx1902))
**Repository:** [github.com/MAVERICKx1902/attendance](https://github.com/MAVERICKx1902/attendance)

---

## License & Copyright

```
Copyright (c) 2025-2026 Mervin Ezekiel V Panikulam & AutoCrat Engineers. All Rights Reserved.

PROPRIETARY & CONFIDENTIAL

This software and its source code are the exclusive property of Mervin Ezekiel V Panikulam
and AutoCrat Engineers. Unauthorised copying, distribution, modification, or use of this software,
in whole or in part, is strictly prohibited without prior written consent from the copyright holders.

This software is provided "AS IS" without warranty of any kind, express or
implied. Mervin Ezekiel V Panikulam and AutoCrat Engineers shall not be held liable
for any damages arising from the use of this software.

For licensing enquiries, contact Mervin Ezekiel V Panikulam or the engineering team at AutoCrat Engineers.
```

---

<p align="center">
  <sub>Built by <strong>AutoCrat Engineers</strong> • © 2025-2026 • All Rights Reserved</sub>
</p>
