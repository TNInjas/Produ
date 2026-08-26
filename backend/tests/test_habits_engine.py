import pytest
from datetime import date
from app.core.database import get_db_cursor
import mysql.connector

def test_create_permanent_and_occasional_habits(client):
    today = date.today()
    # Permanent
    r_perm = client.post("/api/habits", json={
        "name": "Morning Workout",
        "kind": "permanent",
        "active_from": today.isoformat(),
        "reminder_time": "06:30:00"
    })
    assert r_perm.status_code == 201
    assert r_perm.json()["kind"] == "permanent"
    assert r_perm.json()["active_until"] is None

    # Occasional
    r_occ = client.post("/api/habits", json={
        "name": "Weekly Review",
        "kind": "occasional",
        "active_from": today.isoformat(),
        "reminder_time": "18:00:00"
    })
    assert r_occ.status_code == 201
    assert r_occ.json()["kind"] == "occasional"

def test_temporary_habit_validation(client):
    today = date.today()
    # Invalid temporary habit (missing active_until)
    r_inv = client.post("/api/habits", json={
        "name": "Sprint Habit",
        "kind": "temporary",
        "active_from": today.isoformat(),
        "reminder_time": "10:00:00"
    })
    assert r_inv.status_code == 422

    # Valid temporary habit
    r_val = client.post("/api/habits", json={
        "name": "Sprint Habit",
        "kind": "temporary",
        "active_from": today.isoformat(),
        "active_until": "2026-12-31",
        "reminder_time": "10:00:00"
    })
    assert r_val.status_code == 201
    assert r_val.json()["active_until"] == "2026-12-31"

def test_habit_send_log_idempotency_unique_constraint(client):
    today = date.today()
    h = client.post("/api/habits", json={
        "name": "Idempotent Habit",
        "kind": "permanent",
        "active_from": today.isoformat(),
        "reminder_time": "08:00:00"
    }).json()

    habit_id = h["id"]

    with get_db_cursor() as (cursor, conn):
        # First send log insertion
        cursor.execute("""
            INSERT INTO habit_send_log (habit_id, sent_for_date)
            VALUES (%s, %s)
        """, (habit_id, today))
        conn.commit()

        # Duplicate send log insertion on same date -> MUST FAIL UNIQUE CONSTRAINT
        with pytest.raises(mysql.connector.Error) as exc_info:
            cursor.execute("""
                INSERT INTO habit_send_log (habit_id, sent_for_date)
                VALUES (%s, %s)
            """, (habit_id, today))
            conn.commit()
        assert "Duplicate entry" in str(exc_info.value)
