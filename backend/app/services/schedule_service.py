from datetime import datetime, timedelta, date
from app.core.database import get_db_cursor
from app.core.config import settings
from app.schemas.models import (
    ScheduleWeekResponse,
    DaySchedule,
    LockedSlot,
    TaskResponse
)

class ScheduleService:
    @staticmethod
    def get_week_range(target_date: date):
        # Monday = 0, Sunday = 6
        monday = target_date - timedelta(days=target_date.weekday())
        sunday = monday + timedelta(days=6)
        return monday, sunday

    @classmethod
    def get_week_schedule(cls, target_date: date) -> ScheduleWeekResponse:
        monday, sunday = cls.get_week_range(target_date)
        days = []

        with get_db_cursor() as (cursor, conn):
            # Fetch custom type names
            cursor.execute("SELECT name, slot_assignment FROM task_types")
            type_rows = cursor.fetchall()
            type_map = {row["slot_assignment"]: row["name"] for row in type_rows}

            first_3_name = type_map.get("first_3_days", settings.DEFAULT_PHASE1_NAME)
            last_3_name = type_map.get("last_3_days", settings.DEFAULT_PHASE2_NAME)

            # Batch fetch ALL actionable tasks for the week in one query
            cursor.execute("""
                SELECT * FROM tasks
                WHERE scheduled_date BETWEEN %s AND %s
                  AND (complexity = 'simple' OR stage IS NOT NULL OR is_sunday_buffer = TRUE)
                ORDER BY scheduled_date ASC, id ASC
            """, (monday, sunday))
            all_tasks = cursor.fetchall()

            # Group tasks by date
            from collections import defaultdict
            tasks_by_date = defaultdict(list)
            for row in all_tasks:
                tasks_by_date[row["scheduled_date"]].append(row)

            # Sunday buffer count
            sunday_buffer_count = sum(
                1 for row in all_tasks
                if row["scheduled_date"] == sunday and row["is_sunday_buffer"]
            )

            for i in range(7):
                current_day = monday + timedelta(days=i)
                day_name = current_day.strftime("%A")
                is_sunday = (i == 6)

                if i < 3:
                    phase_type = "type1"
                    phase_name = first_3_name
                elif i < 6:
                    phase_type = "type2"
                    phase_name = last_3_name
                else:
                    phase_type = "buffer"
                    phase_name = "Sunday Overflow Buffer"

                day_rows = tasks_by_date.get(current_day, [])
                non_neg_rows = [r for r in day_rows if r["is_non_negotiable"]]
                task_rows = [r for r in day_rows if not r["is_non_negotiable"]]

                def make_task_response(row):
                    return TaskResponse(
                        id=row["id"],
                        title=row["title"],
                        type=row["type"],
                        complexity=row["complexity"],
                        parent_task_id=row["parent_task_id"],
                        stage=row["stage"],
                        scheduled_date=row["scheduled_date"],
                        status=row["status"],
                        is_sunday_buffer=bool(row["is_sunday_buffer"]),
                        is_non_negotiable=bool(row["is_non_negotiable"]),
                        children=[]
                    )

                non_negotiables = [make_task_response(r) for r in non_neg_rows]
                tasks = [make_task_response(r) for r in task_rows]

                days.append(
                    DaySchedule(
                        date=current_day,
                        day_name=day_name,
                        phase_type=phase_type,
                        phase_name=phase_name,
                        is_holiday=False,
                        locked_slots=[],
                        non_negotiables=non_negotiables,
                        tasks=tasks,
                        sunday_buffer_count=sunday_buffer_count if is_sunday else 0
                    )
                )

        return ScheduleWeekResponse(
            week_start=monday,
            week_end=sunday,
            days=days
        )
