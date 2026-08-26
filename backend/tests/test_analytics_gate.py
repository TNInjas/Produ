import pytest
from datetime import date, timedelta
from app.core.database import get_db_cursor

def test_analytics_gate_locked_when_tasks_pending(client):
    today = date.today()
    monday = today - timedelta(days=today.weekday())

    # Create pending task
    client.post("/api/tasks", json={
        "title": "Pending Task",
        "type": "type1",
        "complexity": "simple",
        "scheduled_date": monday.isoformat()
    })

    response = client.get(f"/api/analytics/weekly?date={today.isoformat()}")
    assert response.status_code == 200
    data = response.json()
    assert data["unlocked"] is False
    assert data["pending_tasks_count"] >= 1
    assert data["data"] is None

def test_analytics_gate_unlocked_when_all_resolved(client):
    today = date.today()
    monday = today - timedelta(days=today.weekday())

    # Create task 1 and mark done
    t1 = client.post("/api/tasks", json={
        "title": "Task 1",
        "type": "type1",
        "complexity": "simple",
        "scheduled_date": monday.isoformat()
    }).json()
    client.patch(f"/api/tasks/{t1['id']}/status", json={"status": "done"})

    # Create task 2 and mark missed
    t2 = client.post("/api/tasks", json={
        "title": "Task 2",
        "type": "type2",
        "complexity": "simple",
        "scheduled_date": (monday + timedelta(days=3)).isoformat()
    }).json()
    client.patch(f"/api/tasks/{t2['id']}/status", json={"status": "missed"})

    response = client.get(f"/api/analytics/weekly?date={today.isoformat()}")
    assert response.status_code == 200
    data = response.json()
    assert data["unlocked"] is True
    assert data["pending_tasks_count"] == 0
    assert data["data"] is not None

    analytics = data["data"]
    assert analytics["execution"]["total_scheduled"]["current"] == 2
    assert analytics["execution"]["completed_tasks"]["current"] == 1
    assert analytics["execution"]["completion_rate"]["current"] == 50.0
