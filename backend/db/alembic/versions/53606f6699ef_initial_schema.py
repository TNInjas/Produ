"""initial_schema

Revision ID: 53606f6699ef
Revises: 
Create Date: 2026-08-26 12:58:14.807771

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '53606f6699ef'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute('''
    CREATE TABLE IF NOT EXISTS tasks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(200) NOT NULL,
        type ENUM('type1', 'type2') NOT NULL,
        complexity ENUM('simple', 'complex') NOT NULL,
        parent_task_id INT NULL,
        stage ENUM('plan', 'perform', 'learn') NULL,
        scheduled_date DATE NOT NULL,
        status ENUM('pending', 'done', 'missed') NOT NULL DEFAULT 'pending',
        is_sunday_buffer BOOLEAN NOT NULL DEFAULT FALSE,
        is_non_negotiable BOOLEAN NOT NULL DEFAULT FALSE,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_tasks_parent FOREIGN KEY (parent_task_id) REFERENCES tasks(id) ON DELETE CASCADE,
        INDEX idx_scheduled_date (scheduled_date),
        INDEX idx_status (status),
        INDEX idx_sunday_buffer (scheduled_date, is_sunday_buffer),
        INDEX idx_parent_task (parent_task_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ''')
    
    op.execute('''
    CREATE TABLE IF NOT EXISTS cancellations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        task_id INT NOT NULL,
        reason ENUM('health', 'laziness', 'urgent_work') NOT NULL,
        routed_to ENUM('sunday_buffer', 'backlog') NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_cancellations_task FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
        INDEX idx_created_at (created_at),
        INDEX idx_reason (reason),
        INDEX idx_routed_to (routed_to)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ''')

    op.execute('''
    CREATE TABLE IF NOT EXISTS habits (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        kind ENUM('permanent', 'occasional', 'temporary') NOT NULL,
        active_from DATE NOT NULL,
        active_until DATE NULL,
        reminder_time TIME NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_active_dates (active_from, active_until),
        INDEX idx_reminder_time (reminder_time)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ''')

    op.execute('''
    CREATE TABLE IF NOT EXISTS habit_send_log (
        id INT AUTO_INCREMENT PRIMARY KEY,
        habit_id INT NOT NULL,
        sent_for_date DATE NOT NULL,
        sent_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_habit_send_log_habit FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE,
        UNIQUE KEY uq_habit_date (habit_id, sent_for_date),
        INDEX idx_sent_date (sent_for_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ''')

    op.execute('''
    CREATE TABLE IF NOT EXISTS task_types (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        slot_assignment ENUM('first_3_days', 'last_3_days') NOT NULL UNIQUE,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ''')

    op.execute('''
    CREATE TABLE IF NOT EXISTS system_alerts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        alert_type VARCHAR(50) NOT NULL DEFAULT 'habit_email_failed',
        title VARCHAR(200) NOT NULL,
        message TEXT NOT NULL,
        is_dismissed BOOLEAN NOT NULL DEFAULT FALSE,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_alerts_dismissed (is_dismissed),
        INDEX idx_alerts_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ''')

def downgrade() -> None:
    """Downgrade schema."""
    op.execute('DROP TABLE IF EXISTS system_alerts;')
    op.execute('DROP TABLE IF EXISTS task_types;')
    op.execute('DROP TABLE IF EXISTS habit_send_log;')
    op.execute('DROP TABLE IF EXISTS habits;')
    op.execute('DROP TABLE IF EXISTS cancellations;')
    op.execute('DROP TABLE IF EXISTS tasks;')
