from fastapi import APIRouter, HTTPException
from typing import List
from app.core.database import get_db_cursor
from app.schemas.models import SystemAlertResponse
from app.core.scheduler import retry_all_failed_habits

router = APIRouter(prefix="/api/alerts", tags=["Alerts"])

@router.get("", response_model=List[SystemAlertResponse])
def get_active_alerts():
    with get_db_cursor() as (cursor, conn):
        cursor.execute("""
            SELECT id, alert_type, title, message, is_dismissed, created_at
            FROM system_alerts
            WHERE is_dismissed = FALSE
            ORDER BY id DESC
            LIMIT 10
        """)
        rows = cursor.fetchall()
        return [
            SystemAlertResponse(
                id=row["id"],
                alert_type=row["alert_type"],
                title=row["title"],
                message=row["message"],
                is_dismissed=bool(row["is_dismissed"]),
                created_at=row["created_at"]
            )
            for row in rows
        ]

@router.post("/{alert_id}/dismiss")
def dismiss_alert(alert_id: int):
    with get_db_cursor() as (cursor, conn):
        cursor.execute("UPDATE system_alerts SET is_dismissed = TRUE WHERE id = %s", (alert_id,))
        conn.commit()
    return {"status": "success", "message": "Alert dismissed"}

@router.post("/retry-habits")
def retry_habits():
    count = retry_all_failed_habits()
    return {
        "status": "success",
        "retried_count": count,
        "message": f"Successfully re-attempted delivery for {count} pending habit reminder(s)."
    }
