# Autocrat Attendance & Leave Management System (AMS-AE)
## REST API & System Architecture Reference Manual (v1.1)

---

### Executive Summary

The **Autocrat Attendance & Leave Management System (v1.1)** transitions core attendance log processing from heavy, memory-intensive client-side operations to high-performance, asynchronous server-side computations backed by **PostgreSQL 18** and **Flask**.

This document outlines the API contracts, database architecture, query workflows, and extension patterns.

---

### 1. Architecture & Network Topology

```
┌─────────────────────────────────────────────────────────────┐
│                 Client Layer (Browser / Desktop)            │
│            React 18 + TypeScript + Vite (Port: 5173)         │
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTP / JSON (REST)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 REST API Engine (Flask + CORS)              │
│               backend/api/server.py (Port: 5001)             │
│  ┌───────────────────────┐       ┌────────────────────────┐ │
│  │ backend/api/db.py     │       │ attendance_routes.py   │ │
│  │ ThreadedConnectionPool│ ◄───► │ REST Endpoint Logic    │ │
│  └───────────────────────┘       └────────────────────────┘ │
└──────────────────────────────┬──────────────────────────────┘
                               │ psycopg2 connection pool (Port: 5432)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 Database Layer (PostgreSQL 18)              │
│               Database: "AUTOCRAT ENGINEERS"                │
│  - employees (620 records)                                  │
│  - attendance_logs (128,205 records from Jan to Sep 2026)   │
│  - employee_leave_balance & leave_types                     │
└─────────────────────────────────────────────────────────────┘
```

---

### 2. Database Connection Pool (`backend/api/db.py`)

All database interactions use psycopg2's `ThreadedConnectionPool` to prevent connection exhaustion and eliminate query connection overhead:

- **Host**: `localhost`
- **Port**: `5432`
- **Database**: `AUTOCRAT ENGINEERS`
- **User**: `postgres`
- **Pool Size**: Min 1, Max 20 threads

#### Context Manager Usage Pattern
```python
from backend.api.db import get_db_cursor

with get_db_cursor() as cur:
    cur.execute("SELECT COUNT(*) FROM employees;")
    total = cur.fetchone()[0]
```

---

### 3. REST API Specifications

#### Base URL: `http://localhost:5001`

---

#### 1. System Health & Heartbeat
* **Endpoint**: `GET /api/health`
* **Description**: Verifies active PostgreSQL connection and returns system status. Powers the `🟢 DB Connected` UI badge.
* **Response Status**: `200 OK`
* **Response Schema**:
  ```json
  {
    "status": "connected",
    "database": "AUTOCRAT ENGINEERS",
    "version": "PostgreSQL 18.0, compiled by Visual C++ build 1944, 64-bit"
  }
  ```

---

#### 2. Available Data Months Discovery
* **Endpoint**: `GET /api/months`
* **Description**: Returns all distinct calendar months present in `attendance_logs` with row counts and date boundaries.
* **Response Status**: `200 OK`
* **Response Schema**:
  ```json
  {
    "success": true,
    "months": [
      {
        "month": "2026-08",
        "label": "August 2026",
        "start_date": "2026-08-01",
        "end_date": "2026-08-31",
        "logs_count": 18759
      },
      {
        "month": "2026-09",
        "label": "September 2026",
        "start_date": "2026-09-01",
        "end_date": "2026-09-04",
        "logs_count": 2452
      }
    ]
  }
  ```

---

#### 3. Monthly Attendance & Calculation Matrix
* **Endpoint**: `GET /api/attendance?month=YYYY-MM`
* **Query Parameters**:
  - `month` *(string, optional)*: Targeted month in `YYYY-MM` format (defaults to `2026-08`).
* **Description**: Core engine endpoint. Returns pre-calculated daily matrix, employee information, leave deduction waterfall, and KPI metrics.
* **Response Status**: `200 OK`
* **Key Fields Returned**:
  - `allDates`: Array of date strings for the entire month (`["2026-08-01", ..., "2026-08-31"]`).
  - `matrix`: Array of employee objects with direct date keys (`row["2026-08-01"] = "P"`).
  - `summary`: Computed monthly totals per employee (payable days, PL/CL/SL used, attendance %).
  - `daily`: Detailed punch logs with in/out timestamps, duration, and status code.
  - `leaveDetails`: List of absences, partial leaves (`½P`, `¾P`), and official leave allocations (`PL`, `CL`, `SL`).
  - `meta`: Aggregate statistics (`total_working_hours`, `leave_anomalies_count`, `present_healthy_count`).
* **Sample Response Excerpt**:
  ```json
  {
    "success": true,
    "month": "2026-08",
    "total_employees": 620,
    "allDates": ["2026-08-01", "2026-08-02", "..."],
    "matrix": [
      {
        "emp_id": "212030002",
        "emp_name": "MAHESH T R",
        "department": "03-CNC",
        "designation": "Sr Setter",
        "2026-08-01": "P",
        "2026-08-02": "WO",
        "2026-08-03": "P"
      }
    ],
    "meta": {
      "total_working_hours": 100586.7,
      "leave_anomalies_count": 4002,
      "present_healthy_count": 569
    }
  }
  ```

---

#### 4. Employee Directory
* **Endpoint**: `GET /api/employees`
* **Description**: Returns all 620 active employees. Powers the **Global Command Search (`Ctrl + K`)**.
* **Response Status**: `200 OK`
* **Response Schema**:
  ```json
  {
    "success": true,
    "total": 620,
    "employees": [
      {
        "emp_id": "212030002",
        "emp_name": "MAHESH T R",
        "department": "03-CNC",
        "designation": "Sr Setter",
        "doj": "2018-04-12"
      }
    ]
  }
  ```

---

#### 5. Live Calculations Excel Exporter
* **Endpoint**: `GET /api/export-calculations?month=YYYY-MM`
* **Query Parameters**:
  - `month` *(string, optional)*: Month to export (e.g. `2026-08`).
* **Description**: Directly compiles and streams an exact 5-sheet `Calculations_<YYYY_MM>.xlsx` workbook formatted identically to HR payroll calculation requirements in ~2 seconds.
* **Content-Type**: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`

---

### 4. CLI Standalone Exporter (`export_month_to_calculations.py`)

For automated batch exports or command-line payroll pipelines:

```bash
# Export August 2026 (creates Calculations_2026_08.xlsx in ~2 seconds)
python export_month_to_calculations.py 2026-08

# Export July 2026
python export_month_to_calculations.py 2026-07

# Custom output destination
python export_month_to_calculations.py 2026-08 --output "D:/Payroll/Aug_Calculations.xlsx"
```

The output file contains all 5 required HR sheets:
1. `Monthly_BasicReportForEmployee`
2. `Attendance Export logs`
3. `Leave Details`
4. `File format to upload`
5. `Leave rules`

---

### 5. Status Badge & Hours Classification Legend

| Badge | Status Code | Hours Threshold | Weight |
| :---: | :--- | :--- | :---: |
| **P** | Present | $\ge 8.0\text{ hours}$ | 1.0 |
| **¾P** | Three-Quarter Day | $5.0 \le \text{Hours} < 8.0$ | 0.75 |
| **½P** | Half Day | $4.5 \le \text{Hours} < 5.0$ | 0.5 |
| **A** | Absent | $< 4.5\text{ hours or no punch}$ | 0.0 |
| **WO** | Weekly Off | Sunday / Scheduled off | 1.0 |
| **H** | Holiday | Company Holiday | 1.0 |
| **PL** | Privilege Leave | Paid quota leave | 1.0 |
| **CL** | Casual Leave | Paid quota leave | 1.0 |
| **SL** | Sick Leave | Paid quota leave | 1.0 |
| **-** | Pre-DOJ / Future | $d < \text{DOJ}$ or date $> \text{cutoff}$ | 0.0 |

---

### 6. Development & Maintenance Commands

```bash
# Start Backend API Server
python backend/api/server.py

# Start Frontend Dev Server
cd HMS-Tracker-UI
npm run dev

# Production Build Validation
cd HMS-Tracker-UI
npm run build
```
