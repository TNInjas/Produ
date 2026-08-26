import pytest
from datetime import date, timedelta

def test_health_and_urgent_work_route_to_sunday_buffer(client):
    today = date.today()
    monday = today - timedelta(days=today.weekday())

    # Create task 1
    t1 = client.post("/api/tasks", json={
        "title": "Task 1 (Health)",
        "type": "type1",
        "complexity": "simple",
        "scheduled_date": monday.isoformat()
    }).json()

    # Cancel with Health
    r1 = client.post(f"/api/tasks/{t1['id']}/cancel", json={"reason": "health"})
    assert r1.status_code == 200
    assert r1.json()["routed_to"] == "sunday_buffer"
    assert "Sunday" in r1.json()["message"]

    # Create task 2
    t2 = client.post("/api/tasks", json={
        "title": "Task 2 (Urgent Work)",
        "type": "type2",
        "complexity": "simple",
        "scheduled_date": (monday + timedelta(days=3)).isoformat()
    }).json()

    # Cancel with Urgent Work
    r2 = client.post(f"/api/tasks/{t2['id']}/cancel", json={"reason": "urgent_work"})
    assert r2.status_code == 200
    assert r2.json()["routed_to"] == "sunday_buffer"

def test_sunday_buffer_hard_cap_409_conflict(client):
    today = date.today()
    monday = today - timedelta(days=today.weekday())

    # Fill Sunday buffer with 3 tasks
    for i in range(3):
        t = client.post("/api/tasks", json={
            "title": f"Buffer Fill Task {i+1}",
            "type": "type1",
            "complexity": "simple",
            "scheduled_date": (monday + timedelta(days=i)).isoformat()
        }).json()
        r = client.post(f"/api/tasks/{t['id']}/cancel", json={"reason": "health"})
        assert r.status_code == 200

    # Attempt 4th Sunday buffer task -> MUST REJECT WITH 409 CONFLICT
    t4 = client.post("/api/tasks", json={
        "title": "Buffer Overflow Task 4",
        "type": "type1",
        "complexity": "simple",
        "scheduled_date": (monday + timedelta(days=1)).isoformat()
    }).json()
    r4 = client.post(f"/api/tasks/{t4['id']}/cancel", json={"reason": "health"})
    assert r4.status_code == 409
    assert "Sunday buffer capacity reached" in r4.json()["detail"] or "maximum 3 tasks" in r4.json()["detail"]

def test_laziness_asymmetric_backlog_routing(client):
    today = date.today()
    monday = today - timedelta(days=today.weekday())

    t = client.post("/api/tasks", json={
        "title": "Task Lazy",
        "type": "type1",
        "complexity": "simple",
        "scheduled_date": monday.isoformat()
    }).json()

    # Cancel with Laziness
    r = client.post(f"/api/tasks/{t['id']}/cancel", json={"reason": "laziness"})
    assert r.status_code == 200
    assert r.json()["routed_to"] == "backlog"
    assert "Coaching Backlog" in r.json()["message"]
