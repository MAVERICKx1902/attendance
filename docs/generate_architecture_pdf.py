from fpdf import FPDF
import os

class PDF(FPDF):
    def header(self):
        self.set_font('Arial', 'B', 15)
        self.cell(0, 10, 'Database Scaling & Architecture Roadmap', 0, 1, 'C')
        self.ln(5)

    def footer(self):
        self.set_y(-15)
        self.set_font('Arial', 'I', 8)
        self.cell(0, 10, f'Page {self.page_no()}', 0, 0, 'C')

    def chapter_title(self, title):
        self.set_font('Arial', 'B', 12)
        self.set_fill_color(200, 220, 255)
        self.cell(0, 10, title, 0, 1, 'L', 1)
        self.ln(4)

    def chapter_body(self, body):
        self.set_font('Arial', '', 11)
        self.multi_cell(0, 8, body)
        self.ln(6)

pdf = PDF()
pdf.add_page()

intro = ("This document outlines the evolutionary path for the Autocrat Engineers Attendance App. "
         "It explains how we transition from a manual, Excel-driven process to a fully automated, "
         "limitlessly scalable database-backed application.")
pdf.set_font('Arial', '', 11)
pdf.multi_cell(0, 8, intro)
pdf.ln(8)

pdf.chapter_title('Phase 1: Automating the Manual Work (Where we are now)')
body1 = ("Right now, the workflow relies on two main components:\n"
         "1. A raw Employee Logs file generated from your current hardware/software.\n"
         "2. A calculations.xlsx file where attendance mathematics are done manually.\n\n"
         "Our immediate goal with this React application is to act as the 'brain' that replaces the manual calculations.xlsx file. "
         "You feed it the raw employee logs, and the app's internal logic (like the Half Day, 3/4 Day thresholds, and late punches "
         "we configured) automatically does all the math, flagging, and leave-deductions instantly.")
pdf.chapter_body(body1)

pdf.chapter_title('Phase 2: The Database Transition ("Data is just a query away")')
body2 = ("Once we prove that the app's logic perfectly replaces your manual Excel calculations, we introduce a MySQL (or similar) relational database.\n\n"
         "Instead of uploading Excel files every time, we set up a background script that automatically takes those raw Employee logs "
         "from your existing software and dumps them straight into the database.\n\n"
         "At this point, you completely stop dealing with files. The React app simply queries the database for the data, and it appears instantly on your screen. "
         "The database is structured cleanly, often using 'normalized' tables. For example:\n"
         "- An 'employees' table for names, IDs, and departments.\n"
         "- An 'attendance_logs' table for daily punches.\n"
         "- A 'leave_requests' table for approved paid, casual, or sick leaves.\n\n"
         "A single SQL JOIN query acts like a powerful magnet, pulling this fragmented data together and delivering it perfectly to the UI.")
pdf.chapter_body(body2)

pdf.chapter_title('Phase 3: Limitless Expansion')
body3 = ("This is where the architecture truly shines. Because you structured it so that 'data is just a query away', adding new features becomes incredibly fast. For example:\n\n"
         "1. Payroll Integration:\n"
         "   Want to calculate monthly salaries based on attendance? It is just a SQL query away to aggregate total hours and days present.\n\n"
         "2. Employee Mobile App:\n"
         "   Want employees to check their own attendance on their phones? We build a mobile screen that queries their specific employee ID securely.\n\n"
         "3. Leave Request & Approval System:\n"
         "   Want employees to apply for Paid Leave through the app and have HODs approve it? We just add a 'leave_requests' table to the database and link it to the UI.")
pdf.chapter_body(body3)

pdf.chapter_title('Summary')
summary = ("It is absolutely possible to build it this way. We are currently building the strong 'logic foundation' in Phase 1. "
           "Whenever you are ready to introduce a database, the app is perfectly positioned to scale up to Phase 2 and beyond, "
           "creating a full-fledged enterprise application.")
pdf.chapter_body(summary)

pdf.output('Architecture_Roadmap.pdf', 'F')
print("PDF created successfully as Architecture_Roadmap.pdf")
