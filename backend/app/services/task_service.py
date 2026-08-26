from datetime import datetime, timedelta, date
from fastapi import HTTPException
from app.core.database import get_db_cursor
from app.schemas.models import TaskCreate, TaskResponse, TaskCancelResponse

class TaskService:
    @staticmethod
    def get_upcoming_sunday(target_date: date) -> date:
        # Monday is 0, Sunday is 6
        days_until_sunday = 6 - target_date.weekday()
        if days_until_sunday <= 0:
            days_until_sunday += 7
        return target_date + timedelta(days=days_until_sunday)

    @staticmethod
    def create_task(data: TaskCreate) -> TaskResponse:
        with get_db_cursor() as (cursor, conn):
            if data.complexity == "simple":
                sql = """
                    INSERT INTO tasks (title, type, complexity, scheduled_date, status, is_sunday_buffer, is_non_negotiable)
                    VALUES (%s, %s, %s, %s, 'pending', FALSE, FALSE)
                """
                cursor.execute(sql, (data.title, data.type, data.complexity, data.scheduled_date))
                task_id = cursor.lastrowid
                conn.commit()

                return TaskResponse(
                    id=task_id,
                    title=data.title,
                    type=data.type,
                    complexity=data.complexity,
                    scheduled_date=data.scheduled_date,
                    status="pending",
                    is_sunday_buffer=False,
                    is_non_negotiable=False,
                    children=[]
                )
            else:
                # Complex: Plan -> Perform -> Learn (PPL) atomic multi-row split
                # Insert parent
                parent_sql = """
                    INSERT INTO tasks (title, type, complexity, scheduled_date, status, is_sunday_buffer, is_non_negotiable)
                    VALUES (%s, %s, %s, %s, 'pending', FALSE, FALSE)
                """
                cursor.execute(parent_sql, (data.title, data.type, data.complexity, data.scheduled_date))
                parent_id = cursor.lastrowid

                # Child 1: Plan (Day 0)
                child_sql = """
                    INSERT INTO tasks (title, type, complexity, parent_task_id, stage, scheduled_date, status, is_sunday_buffer, is_non_negotiable)
                    VALUES (%s, %s, 'complex', %s, %s, %s, 'pending', FALSE, FALSE)
                """
                children = []
                stages = [
                    ("plan", f"{data.title} (Plan)", data.scheduled_date),
                    ("perform", f"{data.title} (Perform)", data.scheduled_date + timedelta(days=1)),
                    ("learn", f"{data.title} (Learn)", data.scheduled_date + timedelta(days=2)),
                ]

                for stage_name, child_title, child_date in stages:
                    cursor.execute(child_sql, (child_title, data.type, parent_id, stage_name, child_date))
                    c_id = cursor.lastrowid
                    children.append(TaskResponse(
                        id=c_id,
                        title=child_title,
                        type=data.type,
                        complexity="complex",
                        parent_task_id=parent_id,
                        stage=stage_name,
                        scheduled_date=child_date,
                        status="pending",
                        is_sunday_buffer=False,
                        is_non_negotiable=False,
                        children=[]
                    ))

                conn.commit()

                return TaskResponse(
                    id=parent_id,
                    title=data.title,
                    type=data.type,
                    complexity="complex",
                    scheduled_date=data.scheduled_date,
                    status="pending",
                    is_sunday_buffer=False,
                    is_non_negotiable=False,
                    children=children
                )

    @staticmethod
    def update_status(task_id: int, status: str) -> TaskResponse:
        with get_db_cursor() as (cursor, conn):
            cursor.execute("SELECT * FROM tasks WHERE id = %s", (task_id,))
            row = cursor.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Task not found")

            cursor.execute("UPDATE tasks SET status = %s WHERE id = %s", (status, task_id))
            conn.commit()

            cursor.execute("SELECT * FROM tasks WHERE id = %s", (task_id,))
            updated = cursor.fetchone()

            return TaskResponse(
                id=updated["id"],
                title=updated["title"],
                type=updated["type"],
                complexity=updated["complexity"],
                parent_task_id=updated["parent_task_id"],
                stage=updated["stage"],
                scheduled_date=updated["scheduled_date"],
                status=updated["status"],
                is_sunday_buffer=bool(updated["is_sunday_buffer"]),
                is_non_negotiable=bool(updated["is_non_negotiable"]),
                children=[]
            )

    @staticmethod
    def cancel_task(task_id: int, reason: str) -> TaskCancelResponse:
        with get_db_cursor() as (cursor, conn):
            cursor.execute("SELECT * FROM tasks WHERE id = %s", (task_id,))
            task = cursor.fetchone()
            if not task:
                raise HTTPException(status_code=404, detail="Task not found")

            if task["is_non_negotiable"]:
                raise HTTPException(status_code=400, detail="Nightly non-negotiable items cannot be cancelled. Mark as Done or Missed.")

            if reason in ("health", "urgent_work"):
                sunday_date = TaskService.get_upcoming_sunday(task["scheduled_date"])

                # Check Sunday Buffer capacity (max 3)
                cursor.execute(
                    "SELECT COUNT(*) as count FROM tasks WHERE scheduled_date = %s AND is_sunday_buffer = TRUE",
                    (sunday_date,)
                )
                buffer_result = cursor.fetchone()
                current_count = buffer_result["count"] if buffer_result else 0

                if current_count >= 3:
                    raise HTTPException(
                        status_code=409,
                        detail=f"Sunday buffer capacity reached (maximum 3 tasks allowed for {sunday_date})."
                    )

                # Mark original task as missed
                cursor.execute("UPDATE tasks SET status = 'missed' WHERE id = %s", (task_id,))

                # Route displaced task to Sunday buffer
                buffer_title = f"[Rescheduled] {task['title']}"
                cursor.execute("""
                    INSERT INTO tasks (title, type, complexity, scheduled_date, status, is_sunday_buffer, is_non_negotiable)
                    VALUES (%s, %s, 'simple', %s, 'pending', TRUE, FALSE)
                """, (buffer_title, task["type"], sunday_date))
                
                # Log cancellation audit
                cursor.execute("""
                    INSERT INTO cancellations (task_id, reason, routed_to)
                    VALUES (%s, %s, 'sunday_buffer')
                """, (task_id, reason))

                conn.commit()

                return TaskCancelResponse(
                    task_id=task_id,
                    status="missed",
                    routed_to="sunday_buffer",
                    rescheduled_date=sunday_date,
                    message=f"Task cancelled due to {reason.replace('_', ' ').title()} and rescheduled to Sunday buffer ({sunday_date})."
                )

            elif reason == "laziness":
                # Mark original task as missed
                cursor.execute("UPDATE tasks SET status = 'missed' WHERE id = %s", (task_id,))

                # Log to coaching backlog - NO reschedule
                cursor.execute("""
                    INSERT INTO cancellations (task_id, reason, routed_to)
                    VALUES (%s, 'laziness', 'backlog')
                """, (task_id,))

                conn.commit()

                return TaskCancelResponse(
                    task_id=task_id,
                    status="missed",
                    routed_to="backlog",
                    rescheduled_date=None,
                    message="Task cancelled due to Laziness. Logged to Coaching Backlog. No reschedule slot granted."
                )
            else:
                raise HTTPException(status_code=400, detail="Invalid cancellation reason.")

    @staticmethod
    def delete_task(task_id: int):
        with get_db_cursor() as (cursor, conn):
            cursor.execute("SELECT * FROM tasks WHERE id = %s", (task_id,))
            if not cursor.fetchone():
                raise HTTPException(status_code=404, detail="Task not found")
            # Delete children first, then cancellations, then the task
            cursor.execute("DELETE FROM cancellations WHERE task_id IN (SELECT id FROM tasks WHERE parent_task_id = %s)", (task_id,))
            cursor.execute("DELETE FROM tasks WHERE parent_task_id = %s", (task_id,))
            cursor.execute("DELETE FROM cancellations WHERE task_id = %s", (task_id,))
            cursor.execute("DELETE FROM tasks WHERE id = %s", (task_id,))
            conn.commit()
