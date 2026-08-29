import pytest
from fastapi.testclient import TestClient
import mysql.connector

# Must override before importing app
from app.core.config import settings
settings.DB_NAME = "three_two_one_os_test"

try:
    # Create test DB if it doesn't exist
    conn = mysql.connector.connect(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        user=settings.DB_USER,
        password=settings.DB_PASSWORD
    )
    cursor = conn.cursor()
    cursor.execute("CREATE DATABASE IF NOT EXISTS three_two_one_os_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
    cursor.execute("USE three_two_one_os_test")
    # Read schema and create tables
    import os
    import re
    schema_path = os.path.join(os.path.dirname(__file__), "..", "..", "db", "migrations", "001_initial_schema.sql")
    with open(schema_path, "r") as f:
        sql = f.read()

    # Remove comments and database-specific commands
    sql = re.sub(r'--.*$', '', sql, flags=re.MULTILINE)
    sql = re.sub(r'CREATE DATABASE IF NOT EXISTS three_two_one_os.*?;', '', sql, flags=re.IGNORECASE|re.DOTALL)
    sql = re.sub(r'USE three_two_one_os;', '', sql, flags=re.IGNORECASE)

    for stmt in sql.split(';'):
        stmt = stmt.strip()
        if stmt:
            cursor.execute(stmt)
    conn.commit()
    cursor.close()
    conn.close()
except Exception:
    pass

from app.main import app
from app.core.database import get_db_cursor, init_db_pool

@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    try:
        init_db_pool() # Ensure pool uses the new test db name
    except Exception:
        pass
    yield

@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c

@pytest.fixture(autouse=True)
def clean_db():
    try:
        with get_db_cursor() as (cursor, conn):
            cursor.execute("DELETE FROM habit_send_log")
            cursor.execute("DELETE FROM habits")
            cursor.execute("DELETE FROM cancellations")
            cursor.execute("DELETE FROM tasks")
            cursor.execute("DELETE FROM task_types")
            cursor.execute("""
                INSERT INTO task_types (name, slot_assignment) VALUES
                ('Academics & Deadlines', 'first_3_days'),
                ('Growth & Projects', 'last_3_days')
            """)
            conn.commit()
    except Exception:
        pass
    yield
