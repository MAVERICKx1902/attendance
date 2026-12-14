@echo off
echo Starting Autocrat Attendance...
pip install -r backend/requirements.txt
cd backend && python app.py
pause
