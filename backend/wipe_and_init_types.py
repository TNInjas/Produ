from app.core.database import get_db_cursor

with get_db_cursor() as (cursor, conn):
    cursor.execute("DELETE FROM habit_send_log")
    cursor.execute("DELETE FROM habits")
    cursor.execute("DELETE FROM cancellations")
    cursor.execute("DELETE FROM tasks")
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS task_types (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(150) NOT NULL,
            slot_assignment ENUM('first_3_days', 'last_3_days') NOT NULL UNIQUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    cursor.execute("DELETE FROM task_types")
    # Insert default initial 2 types so user has them or can edit them
    cursor.execute("""
        INSERT INTO task_types (name, slot_assignment) VALUES
        ('Academics & Deadlines', 'first_3_days'),
        ('Growth & Projects', 'last_3_days')
    """)
    conn.commit()
    print("Database wiped clean and 2 initial configurable task types seeded.")
