from app.core.database import get_db_cursor
from app.schemas.models import TaskTypeCreate, TaskTypeResponse
from fastapi import HTTPException

class TaskTypeService:
    @staticmethod
    def get_all_types():
        with get_db_cursor() as (cursor, conn):
            cursor.execute("SELECT id, name, slot_assignment FROM task_types ORDER BY id ASC")
            rows = cursor.fetchall()
            return [
                TaskTypeResponse(
                    id=r["id"],
                    name=r["name"],
                    slot_assignment=r["slot_assignment"]
                )
                for r in rows
            ]

    @staticmethod
    def upsert_type(payload: TaskTypeCreate):
        with get_db_cursor() as (cursor, conn):
            # Check if this slot already exists
            cursor.execute(
                "SELECT id FROM task_types WHERE slot_assignment = %s",
                (payload.slot_assignment,)
            )
            existing = cursor.fetchone()

            if existing:
                cursor.execute(
                    "UPDATE task_types SET name = %s WHERE id = %s",
                    (payload.name, existing["id"])
                )
                conn.commit()
                return TaskTypeResponse(
                    id=existing["id"],
                    name=payload.name,
                    slot_assignment=payload.slot_assignment
                )
            else:
                # Check total count
                cursor.execute("SELECT COUNT(*) as cnt FROM task_types")
                count_res = cursor.fetchone()
                if count_res and count_res["cnt"] >= 2:
                    raise HTTPException(
                        status_code=400,
                        detail="Strict limit of 2 task types reached (one for first 3 days, one for last 3 days)."
                    )

                cursor.execute(
                    "INSERT INTO task_types (name, slot_assignment) VALUES (%s, %s)",
                    (payload.name, payload.slot_assignment)
                )
                conn.commit()
                return TaskTypeResponse(
                    id=cursor.lastrowid,
                    name=payload.name,
                    slot_assignment=payload.slot_assignment
                )

    @staticmethod
    def delete_type(type_id: int):
        with get_db_cursor() as (cursor, conn):
            cursor.execute("SELECT * FROM task_types WHERE id = %s", (type_id,))
            if not cursor.fetchone():
                raise HTTPException(status_code=404, detail="Task type not found")
            cursor.execute("DELETE FROM task_types WHERE id = %s", (type_id,))
            conn.commit()
