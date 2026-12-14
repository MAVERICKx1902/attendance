"""
Re-export module for backward compatibility
"""
import sys, os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

try:
    from attendance_processor import *
    from attendance_processor import process_attendance, save_formatted_excel, parse_leave_summary_df, clean_dataframe, parse_duration_value
except ImportError:
    from backend.attendance_processor import *
    from backend.attendance_processor import process_attendance, save_formatted_excel, parse_leave_summary_df, clean_dataframe, parse_duration_value
