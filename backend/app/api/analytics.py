from fastapi import APIRouter, HTTPException
from datetime import datetime
from app.schemas.models import WeeklyAnalyticsResponse
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])

@router.get("/weekly", response_model=WeeklyAnalyticsResponse)
def get_weekly_analytics(date: str):
    try:
        target_date = datetime.strptime(date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid date format: '{date}'. Expected YYYY-MM-DD.")
    return AnalyticsService.get_weekly_analytics(target_date)
