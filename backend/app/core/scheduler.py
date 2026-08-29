import logging
from datetime import datetime, date
from apscheduler.schedulers.background import BackgroundScheduler
from app.core.database import get_db_cursor
from app.core.timezone import get_today_tz, get_current_time_str
from app.core.config import settings

import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

logger = logging.getLogger("three_two_one_os.scheduler")
scheduler = BackgroundScheduler()

def send_habit_email(habit_name: str, habit_kind: str, reminder_time: str) -> bool:
    """
    Sends habit reminder email with a hard 5-second network timeout.
    Returns True on success, False if disabled/skipped or failed.
    """
    if not settings.EMAIL_ENABLED or not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        logger.warning(f"SMTP credentials not configured on server. Cannot send email reminder for habit: '{habit_name}'")
        raise ValueError("SMTP credentials (SMTP_USER/SMTP_PASSWORD) not configured in Render Environment")

    recipient = settings.NOTIFICATION_RECIPIENT or settings.SMTP_USER
    msg = MIMEMultipart("alternative")
    msg["Subject"] = f"⏰ 3-2-1 OS Habit Reminder: {habit_name}"
    msg["From"] = settings.SMTP_FROM or settings.SMTP_USER
    msg["To"] = recipient

    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 500px; padding: 20px; border: 1px solid #e4e4e7; border-radius: 12px; background-color: #fafafa;">
        <h2 style="color: #18181b; margin-top: 0;">3-2-1 OS Habit Reminder</h2>
        <p style="font-size: 14px; color: #52525b;">It's time to execute your scheduled habit:</p>
        <div style="background-color: #ffffff; border: 1px solid #e4e4e7; border-radius: 8px; padding: 16px; margin: 16px 0;">
            <p style="font-size: 18px; font-weight: bold; color: #18181b; margin: 0 0 8px 0;">{habit_name}</p>
            <span style="display: inline-block; font-size: 11px; text-transform: uppercase; font-weight: bold; background-color: #f4f4f5; color: #71717a; padding: 2px 8px; border-radius: 9999px;">
                {habit_kind} habit
            </span>
            <p style="font-size: 12px; color: #a1a1aa; margin: 8px 0 0 0;">Scheduled for: {reminder_time}</p>
        </div>
        <p style="font-size: 12px; color: #71717a; margin-bottom: 0;">Consistency compounds. Keep your streak alive today!</p>
    </div>
    """
    msg.attach(MIMEText(html, "html"))

    # Hard 5-second network timeout prevents hanging database or server
    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=5) as server:
        server.starttls()
        server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        server.sendmail(msg["From"], [recipient], msg.as_string())
        logger.info(f"Habit email successfully sent to {recipient} for '{habit_name}'")
        return True

def record_dispatch_success(habit_id: int, habit_name: str, today: date, current_time_str: str):
    """Atomic < 2ms DB write on verified email delivery."""
    try:
        with get_db_cursor() as (cursor, conn):
            cursor.execute("""
                INSERT INTO habit_send_log (habit_id, sent_for_date)
                VALUES (%s, %s)
                ON DUPLICATE KEY UPDATE sent_at = CURRENT_TIMESTAMP
            """, (habit_id, today))
            # Auto-dismiss any existing failed alerts for this habit
            cursor.execute("""
                UPDATE system_alerts
                SET is_dismissed = TRUE
                WHERE alert_type = 'habit_email_failed' AND title LIKE %s
            """, (f"%{habit_name}%",))
            conn.commit()
    except Exception as e:
        logger.error(f"Failed to record dispatch success for habit {habit_id}: {e}")

def record_dispatch_failure(habit_id: int, habit_name: str, error_msg: str):
    """Logs failure to system_alerts so the user is immediately alerted on their UI."""
    try:
        with get_db_cursor() as (cursor, conn):
            cursor.execute("""
                INSERT INTO system_alerts (alert_type, title, message, is_dismissed)
                VALUES ('habit_email_failed', %s, %s, FALSE)
            """, (
                f"Reminder Delivery Failed: {habit_name}",
                f"Failed to dispatch email reminder for '{habit_name}' at scheduled time. Reason: {error_msg}. You can retry sending now."
            ))
            conn.commit()
    except Exception as e:
        logger.error(f"Failed to record dispatch failure alert: {e}")

def check_and_dispatch_habits():
    """
    Decoupled 4-Step Resilient Dispatch Pipeline:
    1. Query due habits & release DB connection (< 2ms)
    2. Dispatch emails with 5s timeout (zero DB load)
    3. Atomic success logging (< 2ms)
    4. Immediate failure alerting for UI resolution
    """
    due_habits = []
    today = get_today_tz()
    current_time_str = get_current_time_str()

    # Step 1: Query Due Habits (< 2ms) and immediately release DB
    try:
        with get_db_cursor() as (cursor, conn):
            cursor.execute("SELECT GET_LOCK('three_two_one_habit_dispatch_lock', 0) AS lock_acquired")
            lock_res = cursor.fetchone()
            if not lock_res or lock_res.get("lock_acquired") != 1:
                logger.debug("Habit dispatcher lock busy on another worker. Falling back immediately.")
                return

            try:
                cursor.execute("""
                    SELECT h.id, h.name, h.kind, h.active_from, h.active_until, h.reminder_time
                    FROM habits h
                    LEFT JOIN habit_send_log hsl ON h.id = hsl.habit_id AND hsl.sent_for_date = %s
                    WHERE h.active_from <= %s
                      AND (h.active_until IS NULL OR h.active_until >= %s)
                      AND h.reminder_time <= %s
                      AND hsl.id IS NULL
                """, (today, today, today, current_time_str))
                due_habits = cursor.fetchall()
            finally:
                cursor.execute("SELECT RELEASE_LOCK('three_two_one_habit_dispatch_lock')")
                cursor.fetchall()
    except Exception as e:
        logger.error(f"Error querying due habits: {e}")
        return

    # Step 2 & 3: Dispatch Emails (Zero DB connection held) + Atomic Confirmation Log
    for habit in due_habits:
        habit_id = habit["id"]
        habit_name = habit["name"]
        habit_kind = habit["kind"]
        reminder_time = str(habit["reminder_time"])

        try:
            success = send_habit_email(habit_name, habit_kind, reminder_time)
            if success:
                record_dispatch_success(habit_id, habit_name, today, current_time_str)
            else:
                record_dispatch_failure(habit_id, habit_name, "Email service disabled or rejected")
        except Exception as e:
            logger.error(f"SMTP delivery failed for habit '{habit_name}': {e}")
            # Step 4: User is informed on their UI via system_alerts, and habit is NOT marked sent so it can retry
            record_dispatch_failure(habit_id, habit_name, str(e))

def retry_all_failed_habits() -> int:
    """Manually triggered by the user via UI 'Retry Now' button."""
    today = get_today_tz()
    current_time_str = get_current_time_str()
    retried_count = 0

    with get_db_cursor() as (cursor, conn):
        cursor.execute("""
            SELECT h.id, h.name, h.kind, h.reminder_time
            FROM habits h
            LEFT JOIN habit_send_log hsl ON h.id = hsl.habit_id AND hsl.sent_for_date = %s
            WHERE h.active_from <= %s
              AND (h.active_until IS NULL OR h.active_until >= %s)
              AND hsl.id IS NULL
        """, (today, today, today))
        habits_to_retry = cursor.fetchall()

    for habit in habits_to_retry:
        try:
            send_habit_email(habit["name"], habit["kind"], str(habit["reminder_time"]))
            record_dispatch_success(habit["id"], habit["name"], today, current_time_str)
            retried_count += 1
        except Exception as e:
            logger.error(f"Manual retry failed for habit '{habit['name']}': {e}")
            record_dispatch_failure(habit["id"], habit["name"], str(e))

    return retried_count

def start_scheduler():
    if not scheduler.running:
        scheduler.add_job(
            check_and_dispatch_habits,
            "interval",
            minutes=1,
            id="habit_dispatch_job",
            replace_existing=True
        )
        scheduler.start()
        logger.info("APScheduler Background Habit Dispatcher Started.")

def stop_scheduler():
    if scheduler.running:
        scheduler.shutdown()
        logger.info("APScheduler Background Habit Dispatcher Stopped.")

