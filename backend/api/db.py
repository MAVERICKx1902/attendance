"""
Database Connector for AUTOCRAT ENGINEERS PostgreSQL Database
"""

import os
import psycopg2
from psycopg2.pool import ThreadedConnectionPool
from contextlib import contextmanager

DB_CONFIG = {
    "host": os.environ.get("PGHOST", "localhost"),
    "port": int(os.environ.get("PGPORT", 5432)),
    "dbname": os.environ.get("PGDATABASE", "AUTOCRAT ENGINEERS"),
    "user": os.environ.get("PGUSER", "postgres"),
    "password": os.environ.get("PGPASSWORD", "12345")
}

# Connection pool for high-performance concurrent queries
try:
    pool = ThreadedConnectionPool(minconn=1, maxconn=10, **DB_CONFIG)
    print(f"[DB] Initialized connection pool for '{DB_CONFIG['dbname']}' on {DB_CONFIG['host']}:{DB_CONFIG['port']}")
except Exception as e:
    pool = None
    print(f"[DB Error] Failed to initialize connection pool: {e}")

@contextmanager
def get_db_cursor():
    """Provides a transactional database cursor from the connection pool."""
    if pool:
        conn = pool.getconn()
        try:
            with conn.cursor() as cur:
                yield cur
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            pool.putconn(conn)
    else:
        conn = psycopg2.connect(**DB_CONFIG)
        try:
            with conn.cursor() as cur:
                yield cur
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()
