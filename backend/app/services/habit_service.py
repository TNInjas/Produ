from typing import List
from app.core.database import get_db_cursor
from app.schemas.models import HabitCreate, HabitResponse

class HabitService:
    @staticmethod
    def get_habits() -> List[HabitResponse]:
        with get_db_cursor() as (cursor, conn):
            cursor.execute("SELECT * FROM habits ORDER BY id ASC")
            rows = cursor.fetchall()
            return [
                HabitResponse(
                    id=row["id"],
                    name=row["name"],
                    kind=row["kind"],
                    active_from=row["active_from"],
                    active_until=row["active_until"],
                    reminder_time=str(row["reminder_time"]),
                    created_at=row["created_at"]
                )
                for row in rows
            ]

    @staticmethod
    def create_habit(data: HabitCreate) -> HabitResponse:
        with get_db_cursor() as (cursor, conn):
            cursor.execute("""
                INSERT INTO habits (name, kind, active_from, active_until, reminder_time)
                VALUES (%s, %s, %s, %s, %s)
            """, (data.name, data.kind, data.active_from, data.active_until, data.reminder_time))
            habit_id = cursor.lastrowid
            conn.commit()

            return HabitResponse(
                id=habit_id,
                name=data.name,
                kind=data.kind,
                active_from=data.active_from,
                active_until=data.active_until,
                reminder_time=data.reminder_time,
                created_at=None
            )

    @staticmethod
    def delete_habit(habit_id: int):
        with get_db_cursor() as (cursor, conn):
            cursor.execute("SELECT * FROM habits WHERE id = %s", (habit_id,))
            if not cursor.fetchone():
                from fastapi import HTTPException
                raise HTTPException(status_code=404, detail="Habit not found")
            cursor.execute("DELETE FROM habit_send_log WHERE habit_id = %s", (habit_id,))
            cursor.execute("DELETE FROM habits WHERE id = %s", (habit_id,))
            conn.commit()
