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
        self.ln(4)

    def draw_flowchart(self, title, steps):
        self.ln(2)
        self.set_font('Arial', 'B', 11)
        self.cell(0, 10, title, 0, 1, 'C')
        
        y = self.get_y() + 2
        box_w = 40
        box_h = 15
        spacing = 15
        
        # Center the flowchart
        total_width = (len(steps) * box_w) + ((len(steps) - 1) * spacing)
        start_x = (210 - total_width) / 2  # A4 width is 210mm
        
        for i, step in enumerate(steps):
            x = start_x + i * (box_w + spacing)
            
            # Box
            self.set_fill_color(240, 248, 255)
            self.rect(x, y, box_w, box_h, 'DF')
            
            # Text
            self.set_xy(x, y)
            self.set_font('Arial', 'B', 9)
            
            # If text has newline, adjust multi_cell height
            if '\n' in step:
                self.set_xy(x, y + 2.5)
                self.multi_cell(box_w, 5, step, 0, 'C')
            else:
                self.multi_cell(box_w, box_h, step, 0, 'C')
            
            # Arrow
            if i < len(steps) - 1:
                arrow_x = x + box_w
                arrow_y = y + box_h / 2
                self.set_line_width(0.5)
                self.line(arrow_x, arrow_y, arrow_x + spacing - 2, arrow_y)
                # Arrow head
                self.line(arrow_x + spacing - 2, arrow_y, arrow_x + spacing - 5, arrow_y - 2)
                self.line(arrow_x + spacing - 2, arrow_y, arrow_x + spacing - 5, arrow_y + 2)
                self.set_line_width(0.2)
        
        self.set_y(y + box_h + 8)

    def draw_branching_flowchart(self, title, central_node, branches):
        self.ln(2)
        self.set_font('Arial', 'B', 11)
        self.cell(0, 10, title, 0, 1, 'C')
        
        y_top = self.get_y() + 2
        box_w = 45
        box_h = 15
        
        # Center node
        center_x = (210 - box_w) / 2
        self.set_fill_color(240, 248, 255)
        self.rect(center_x, y_top, box_w, box_h, 'DF')
        self.set_xy(center_x, y_top)
        self.set_font('Arial', 'B', 9)
        if '\n' in central_node:
            self.set_xy(center_x, y_top + 2.5)
            self.multi_cell(box_w, 5, central_node, 0, 'C')
        else:
            self.multi_cell(box_w, box_h, central_node, 0, 'C')
            
        # Draw vertical line down from center node
        line_start_y = y_top + box_h
        line_end_y = line_start_y + 10
        self.set_line_width(0.5)
        self.line(center_x + box_w/2, line_start_y, center_x + box_w/2, line_end_y)
        
        # Draw horizontal connecting line
        spacing = 15
        total_width = (len(branches) * box_w) + ((len(branches) - 1) * spacing)
        start_x = (210 - total_width) / 2
        
        first_branch_center = start_x + box_w/2
        last_branch_center = start_x + (len(branches)-1)*(box_w+spacing) + box_w/2
        self.line(first_branch_center, line_end_y, last_branch_center, line_end_y)
        
        y_bottom = line_end_y + 6
        
        # Branches
        for i, branch in enumerate(branches):
            x = start_x + i * (box_w + spacing)
            
            # draw arrow down
            self.line(x + box_w/2, line_end_y, x + box_w/2, y_bottom)
            # Arrow head
            self.line(x + box_w/2, y_bottom, x + box_w/2 - 2, y_bottom - 3)
            self.line(x + box_w/2, y_bottom, x + box_w/2 + 2, y_bottom - 3)
            
            # Box
            self.set_fill_color(230, 255, 230) # light green for expansion
            self.rect(x, y_bottom, box_w, box_h, 'DF')
            
            # Text
            self.set_font('Arial', 'B', 8)
            if '\n' in branch:
                self.set_xy(x, y_bottom + 2.5)
                self.multi_cell(box_w, 5, branch, 0, 'C')
            else:
                self.set_xy(x, y_bottom)
                self.multi_cell(box_w, box_h, branch, 0, 'C')
                
        self.set_line_width(0.2)
        self.set_y(y_bottom + box_h + 10)


pdf = PDF()
pdf.add_page()

intro = ("This document outlines the evolutionary path for the Autocrat Engineers Attendance App. "
         "It explains how we transition from a manual, Excel-driven process to a fully automated, "
         "limitlessly scalable database-backed application, complete with structural flowcharts.")
pdf.set_font('Arial', '', 11)
pdf.multi_cell(0, 8, intro)
pdf.ln(4)

pdf.chapter_title('Phase 1: Automating the Manual Work (Current State)')
body1 = ("Right now, the workflow relies on two main components:\n"
         "1. A raw Employee Logs file generated from your current hardware/software.\n"
         "2. A calculations.xlsx file where attendance mathematics are done manually.\n\n"
         "Our immediate goal with this React application is to act as the 'brain' that replaces the manual calculations.xlsx file. "
         "You feed it the raw employee logs, and the app's internal logic automatically does all the math, flagging, and leave-deductions instantly.")
pdf.chapter_body(body1)

pdf.draw_flowchart("Current Architecture Flow (Phase 1)", [
    "Raw Employee\nLogs (File)", 
    "React App\n(Auto-Calculates)", 
    "Processed\nState (Memory)", 
    "Dashboard UI\n(Visuals)"
])

pdf.chapter_title('Phase 2: The Database Transition')
body2 = ("Once the logic is perfected, we introduce a MySQL relational database.\n\n"
         "Instead of uploading Excel files every time, a background script automatically takes the raw Employee logs "
         "and dumps them straight into the database.\n\n"
         "The React app simply queries the database for the data via a backend API, and it appears instantly on your screen. "
         "A single SQL JOIN query acts like a powerful magnet, pulling fragmented data together perfectly.")
pdf.chapter_body(body2)

pdf.draw_flowchart("Database Architecture Flow (Phase 2)", [
    "MySQL Database\n(Logs & Leaves)", 
    "Backend API\n(SQL JOIN Query)", 
    "React App\n(Data Mapping)", 
    "Dashboard UI\n(Seamless)"
])

# Adding a page break if needed, but wait it should auto page break.
pdf.add_page()

pdf.chapter_title('Phase 3: Limitless Expansion')
body3 = ("Because you structured it so that 'data is just a query away', adding new features becomes incredibly fast. "
         "Once the central MySQL database is in place, it becomes the single source of truth that feeds into endless new tools. For example:\n\n"
         "1. Payroll Integration: SQL queries instantly aggregate total hours and days present for automated salary calculation.\n\n"
         "2. Employee Mobile App: Employees can check their own attendance securely on their phones.\n\n"
         "3. Leave Request System: Employees apply for Paid Leave through the app, saving directly to the 'leave_requests' table.")
pdf.chapter_body(body3)

pdf.draw_branching_flowchart(
    "Ecosystem Expansion Flow (Phase 3)",
    "Centralized MySQL\nDatabase",
    [
        "Automated\nPayroll System",
        "Employee self-service\nMobile App",
        "Manager Leave\nApproval Portal"
    ]
)

pdf.chapter_title('Summary')
summary = ("By building the strong logic foundation now, you ensure that the transition to Phase 2 and 3 will be incredibly smooth. "
           "The user interface will remain consistent, while the underlying 'engine' scales up to handle thousands of employees and limitless new feature modules.")
pdf.chapter_body(summary)


pdf.output('Architecture_Roadmap_with_Flowcharts.pdf', 'F')
print("PDF created successfully as Architecture_Roadmap_with_Flowcharts.pdf")
