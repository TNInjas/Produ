from fastapi import APIRouter, HTTPException
from datetime import date, datetime
from app.schemas.models import ScheduleWeekResponse
from app.services.schedule_service import ScheduleService

router = APIRouter(prefix="/api/schedule", tags=["Schedule"])

@router.get("/week/{date_str}", response_model=ScheduleWeekResponse)
def get_week_schedule(date_str: str):
    try:
        target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid date format: '{date_str}'. Expected YYYY-MM-DD.")
    return ScheduleService.get_week_schedule(target_date)
