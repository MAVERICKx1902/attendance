"""
Flask REST API Server for Autocrat Attendance
Stored in backend/api/server.py
"""

import os
import sys
from flask import Flask, jsonify
from flask_cors import CORS

# Add root directory to sys.path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))

from backend.api.attendance_routes import api_bp

app = Flask(__name__)
# Enable CORS for frontend running on Vite (localhost:5173, localhost:5174, etc.)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# Register blueprints
app.register_blueprint(api_bp)

@app.route('/')
def index():
    return jsonify({
        "app": "Autocrat Attendance & HR API",
        "version": "1.1",
        "database": "AUTOCRAT ENGINEERS",
        "endpoints": [
            "/api/health",
            "/api/months",
            "/api/attendance?month=YYYY-MM",
            "/api/employees",
            "/api/export-calculations?month=YYYY-MM",
            "/api/export-upload-template?month=YYYY-MM"
        ]
    })

if __name__ == '__main__':
    port = int(os.environ.get("PORT", 5001))
    print(f"\n=======================================================")
    print(f"🚀 Autocrat Attendance API running on http://localhost:{port}")
    print(f"   Database: AUTOCRAT ENGINEERS (PostgreSQL 18)")
    print(f"=======================================================\n")
    app.run(host='0.0.0.0', port=port, debug=False)
