"""
Script to ensure Suhas HR user profile is seeded and verified in PostgreSQL / SQLite.
"""
import sys
import os

# Add backend directory to sys.path
backend_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "backend")
sys.path.insert(0, backend_dir)

from database import get_connection, init_db, authenticate_user_db

def main():
    print("Initializing Database and Seeds...")
    init_db()

    conn, db_type = get_connection()
    cursor = conn.cursor()

    print(f"Connected to database type: {db_type}")
    if db_type == "postgresql":
        cursor.execute("SELECT id, email, full_name, role, is_active FROM users WHERE LOWER(email) = 'suhas@autocratengineers.in';")
        user = cursor.fetchone()
        print(f"PostgreSQL User Record: {user}")
    else:
        cursor.execute("SELECT id, email, full_name, role, is_active FROM users WHERE LOWER(email) = 'suhas@autocratengineers.in';")
        user = cursor.fetchone()
        print(f"SQLite User Record: {dict(user) if user else None}")

    conn.close()

    # Test authentication
    auth_result = authenticate_user_db("Suhas@autocratengineers.in", "12345")
    print("Authentication test result for Suhas@autocratengineers.in / 12345:")
    print(auth_result)
    assert auth_result is not None, "Authentication failed!"
    assert auth_result["role"] == "hr", f"Role mismatch: {auth_result['role']}"
    print("ALL VERIFICATIONS PASSED!")

if __name__ == "__main__":
    main()
