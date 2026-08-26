import logging
from datetime import datetime, date
from zoneinfo import ZoneInfo
from app.core.config import settings

logger = logging.getLogger("three_two_one_os.timezone")

def get_now_tz() -> datetime:
    """
    Returns current datetime in the configured APP_TIMEZONE (default: Asia/Kolkata).
    Falls back gracefully to local system time if ZoneInfo lookup fails.
    """
    try:
        tz = ZoneInfo(settings.APP_TIMEZONE)
        return datetime.now(tz)
    except Exception as e:
        logger.warning(f"Failed to resolve timezone '{settings.APP_TIMEZONE}', falling back to local time: {e}")
        return datetime.now()

def get_today_tz() -> date:
    """Returns today's date in configured APP_TIMEZONE."""
    return get_now_tz().date()

def get_current_time_str() -> str:
    """Returns formatted HH:MM:00 string in configured APP_TIMEZONE."""
    return get_now_tz().strftime("%H:%M:00")
