from datetime import date, timedelta
from app.core.database import get_db_cursor
from app.schemas.models import (
    WeeklyAnalyticsResponse,
    WeeklyComparativeAnalyticsData,
    MetricComparison,
    CategoryComparison,
    ExecutionComparison,
    BacklogComparison,
    DisruptionReasonComparison,
    RescheduleComparison
)
from app.services.schedule_service import ScheduleService

class AnalyticsService:
    @classmethod
    def _compute_week_stats(cls, cursor, start_date: date, end_date: date):
        # 1. Actionable Tasks by status (exclude PPL parent container tasks)
        cursor.execute("""
            SELECT status, type, is_non_negotiable, title, COUNT(*) as count
            FROM tasks
            WHERE scheduled_date BETWEEN %s AND %s
              AND (complexity = 'simple' OR stage IS NOT NULL OR is_sunday_buffer = TRUE)
            GROUP BY status, type, is_non_negotiable, title
        """, (start_date, end_date))
        task_breakdown = cursor.fetchall()

        total_scheduled = 0
        completed_tasks = 0
        missed_tasks = 0
        pending_tasks = 0

        type1_sched, type1_comp = 0, 0
        type2_sched, type2_comp = 0, 0

        notes_misses = 0
        recall_misses = 0
        dpp_misses = 0

        for row in task_breakdown:
            cnt = row["count"]
            st = row["status"]
            tp = row["type"]
            title = row["title"].lower()
            is_non = bool(row["is_non_negotiable"])

            total_scheduled += cnt
            if st == "done":
                completed_tasks += cnt
                if tp == "type1":
                    type1_comp += cnt
                elif tp == "type2":
                    type2_comp += cnt
            elif st == "missed":
                missed_tasks += cnt
                if is_non:
                    if "note" in title:
                        notes_misses += cnt
                    elif "recall" in title:
                        recall_misses += cnt
                    elif "dpp" in title or "practice" in title:
                        dpp_misses += cnt
            elif st == "pending":
                pending_tasks += cnt

            if tp == "type1":
                type1_sched += cnt
            elif tp == "type2":
                type2_sched += cnt

        comp_rate = round((completed_tasks / total_scheduled * 100), 1) if total_scheduled > 0 else 0.0
        t1_rate = round((type1_comp / type1_sched * 100), 1) if type1_sched > 0 else 0.0
        t2_rate = round((type2_comp / type2_sched * 100), 1) if type2_sched > 0 else 0.0

        # 2. Cancellations & Disruptions in week
        cursor.execute("""
            SELECT c.reason, c.routed_to, COUNT(*) as count
            FROM cancellations c
            JOIN tasks t ON c.task_id = t.id
            WHERE t.scheduled_date BETWEEN %s AND %s
            GROUP BY c.reason, c.routed_to
        """, (start_date, end_date))
        cancellation_rows = cursor.fetchall()

        health_cnt = 0
        laziness_cnt = 0
        urgent_cnt = 0
        backlog_created = 0

        for row in cancellation_rows:
            r = row["reason"]
            cnt = row["count"]
            if r == "health":
                health_cnt += cnt
            elif r == "laziness":
                laziness_cnt += cnt
                backlog_created += cnt
            elif r == "urgent_work":
                urgent_cnt += cnt

        total_disruptions = health_cnt + laziness_cnt + urgent_cnt

        # 3. Sunday Buffer tasks
        sunday_date = end_date
        cursor.execute("""
            SELECT COUNT(*) as count
            FROM tasks
            WHERE scheduled_date = %s AND is_sunday_buffer = TRUE
        """, (sunday_date,))
        buf_res = cursor.fetchone()
        sunday_buffer_count = buf_res["count"] if buf_res else 0

        # Carry forward overflow
        reschedule_disruptions = health_cnt + urgent_cnt
        overflow_count = max(0, reschedule_disruptions - 3)

        # 4. Habits consistency in window
        cursor.execute("""
            SELECT kind, COUNT(DISTINCT h.id) as habit_count, COUNT(DISTINCT l.id) as sends_count
            FROM habits h
            LEFT JOIN habit_send_log l ON h.id = l.habit_id AND l.sent_for_date BETWEEN %s AND %s
            WHERE h.active_from <= %s AND (h.active_until IS NULL OR h.active_until >= %s)
            GROUP BY kind
        """, (start_date, end_date, end_date, start_date))
        habit_rows = cursor.fetchall()

        habit_map = {row["kind"]: row for row in habit_rows}
        # Permanent
        perm_info = habit_map.get("permanent", {"habit_count": 0, "sends_count": 0})
        days_in_week = 7
        perm_expected = perm_info["habit_count"] * days_in_week
        perm_rate = round((perm_info["sends_count"] / perm_expected * 100), 1) if perm_expected > 0 else 0.0

        occ_info = habit_map.get("occasional", {"habit_count": 0, "sends_count": 0})
        occ_expected = occ_info["habit_count"] * days_in_week
        occ_rate = round((occ_info["sends_count"] / occ_expected * 100), 1) if occ_expected > 0 else 0.0

        temp_info = habit_map.get("temporary", {"habit_count": 0, "sends_count": 0})
        temp_expected = temp_info["habit_count"] * days_in_week
        temp_rate = round((temp_info["sends_count"] / temp_expected * 100), 1) if temp_expected > 0 else 0.0

        return {
            "total_scheduled": total_scheduled,
            "completed_tasks": completed_tasks,
            "missed_tasks": missed_tasks,
            "pending_tasks": pending_tasks,
            "completion_rate": comp_rate,
            "type1": {"scheduled": type1_sched, "completed": type1_comp, "rate": t1_rate},
            "type2": {"scheduled": type2_sched, "completed": type2_comp, "rate": t2_rate},
            "notes_misses": notes_misses,
            "recall_misses": recall_misses,
            "dpp_misses": dpp_misses,
            "total_nightly_misses": notes_misses + recall_misses + dpp_misses,
            "coaching_backlogs_created": backlog_created,
            "health_cnt": health_cnt,
            "laziness_cnt": laziness_cnt,
            "urgent_cnt": urgent_cnt,
            "total_disruptions": total_disruptions,
            "sunday_buffer_count": sunday_buffer_count,
            "overflow_count": overflow_count,
            "habit_permanent_rate": perm_rate,
            "habit_occasional_rate": occ_rate,
            "habit_temporary_rate": temp_rate,
        }

    @classmethod
    def get_weekly_analytics(cls, target_date: date) -> WeeklyAnalyticsResponse:
        # Current week Monday-Sunday
        curr_monday, curr_sunday = ScheduleService.get_week_range(target_date)
        # Previous week Monday-Sunday
        prev_monday = curr_monday - timedelta(days=7)
        prev_sunday = curr_sunday - timedelta(days=7)

        with get_db_cursor() as (cursor, conn):
            # Check pending actionable tasks in current week (exclude PPL parent container tasks)
            cursor.execute("""
                SELECT COUNT(*) as pending_count 
                FROM tasks 
                WHERE scheduled_date BETWEEN %s AND %s 
                  AND status = 'pending'
                  AND (complexity = 'simple' OR stage IS NOT NULL OR is_sunday_buffer = TRUE)
            """, (curr_monday, curr_sunday))
            pending_res = cursor.fetchone()
            pending_count = pending_res["pending_count"] if pending_res else 0

            if pending_count > 0:
                return WeeklyAnalyticsResponse(
                    unlocked=False,
                    message=f"Weekly comparative analysis is locked. {pending_count} tasks remain pending for week {curr_monday} to {curr_sunday}.",
                    pending_tasks_count=pending_count,
                    data=None
                )

            curr_stats = cls._compute_week_stats(cursor, curr_monday, curr_sunday)
            prev_stats = cls._compute_week_stats(cursor, prev_monday, prev_sunday)

            # Cumulative Backlog Total (All Time)
            cursor.execute("SELECT COUNT(*) as total FROM cancellations WHERE routed_to = 'backlog'")
            backlog_all = cursor.fetchone()
            cumulative_backlog = backlog_all["total"] if backlog_all else 0

            # Delta helper
            def mk_metric(curr_val, prev_val):
                return MetricComparison(
                    current=float(curr_val),
                    previous=float(prev_val),
                    delta=round(float(curr_val) - float(prev_val), 1)
                )

            data = WeeklyComparativeAnalyticsData(
                week_start=curr_monday,
                week_end=curr_sunday,
                prev_week_start=prev_monday,
                prev_week_end=prev_sunday,
                execution=ExecutionComparison(
                    total_scheduled=mk_metric(curr_stats["total_scheduled"], prev_stats["total_scheduled"]),
                    completed_tasks=mk_metric(curr_stats["completed_tasks"], prev_stats["completed_tasks"]),
                    completion_rate=mk_metric(curr_stats["completion_rate"], prev_stats["completion_rate"]),
                    type1_current=CategoryComparison(
                        scheduled=curr_stats["type1"]["scheduled"],
                        completed=curr_stats["type1"]["completed"],
                        rate=curr_stats["type1"]["rate"]
                    ),
                    type1_previous=CategoryComparison(
                        scheduled=prev_stats["type1"]["scheduled"],
                        completed=prev_stats["type1"]["completed"],
                        rate=prev_stats["type1"]["rate"]
                    ),
                    type2_current=CategoryComparison(
                        scheduled=curr_stats["type2"]["scheduled"],
                        completed=curr_stats["type2"]["completed"],
                        rate=curr_stats["type2"]["rate"]
                    ),
                    type2_previous=CategoryComparison(
                        scheduled=prev_stats["type2"]["scheduled"],
                        completed=prev_stats["type2"]["completed"],
                        rate=prev_stats["type2"]["rate"]
                    ),
                    habit_permanent=mk_metric(curr_stats["habit_permanent_rate"], prev_stats["habit_permanent_rate"]),
                    habit_occasional=mk_metric(curr_stats["habit_occasional_rate"], prev_stats["habit_occasional_rate"]),
                    habit_temporary=mk_metric(curr_stats["habit_temporary_rate"], prev_stats["habit_temporary_rate"]),
                ),
                backlog=BacklogComparison(
                    coaching_backlogs_created=mk_metric(curr_stats["coaching_backlogs_created"], prev_stats["coaching_backlogs_created"]),
                    notes_misses=mk_metric(curr_stats["notes_misses"], prev_stats["notes_misses"]),
                    recall_misses=mk_metric(curr_stats["recall_misses"], prev_stats["recall_misses"]),
                    dpp_misses=mk_metric(curr_stats["dpp_misses"], prev_stats["dpp_misses"]),
                    total_nightly_misses=mk_metric(curr_stats["total_nightly_misses"], prev_stats["total_nightly_misses"]),
                    cumulative_backlog_total=cumulative_backlog
                ),
                reschedule=RescheduleComparison(
                    sunday_reschedule_count=mk_metric(curr_stats["sunday_buffer_count"], prev_stats["sunday_buffer_count"]),
                    overflow_carry_forward=mk_metric(curr_stats["overflow_count"], prev_stats["overflow_count"]),
                    reasons=DisruptionReasonComparison(
                        health=mk_metric(curr_stats["health_cnt"], prev_stats["health_cnt"]),
                        laziness=mk_metric(curr_stats["laziness_cnt"], prev_stats["laziness_cnt"]),
                        urgent_work=mk_metric(curr_stats["urgent_cnt"], prev_stats["urgent_cnt"]),
                        total_disruptions=mk_metric(curr_stats["total_disruptions"], prev_stats["total_disruptions"]),
                    )
                )
            )

            return WeeklyAnalyticsResponse(
                unlocked=True,
                message="Weekly comparative analysis unlocked.",
                pending_tasks_count=0,
                data=data
            )
