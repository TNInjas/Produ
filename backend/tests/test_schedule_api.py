import pytest
from datetime import date

def test_task_types_api_strict_limit_two(client):
    # Retrieve initial types
    r = client.get("/api/task-types")
    assert r.status_code == 200
    types = r.json()
    assert len(types) == 2

    # Update slot 1
    r_up1 = client.post("/api/task-types", json={
        "name": "Machine Learning & AI",
        "slot_assignment": "first_3_days"
    })
    assert r_up1.status_code == 200
    assert r_up1.json()["name"] == "Machine Learning & AI"

    # Update slot 2
    r_up2 = client.post("/api/task-types", json={
        "name": "Fullstack Engineering",
        "slot_assignment": "last_3_days"
    })
    assert r_up2.status_code == 200
    assert r_up2.json()["name"] == "Fullstack Engineering"

    # Verify total count is still strictly 2
    r_final = client.get("/api/task-types")
    assert len(r_final.json()) == 2

def test_week_schedule_api(client):
    today = date.today()
    response = client.get(f"/api/schedule/week/{today.isoformat()}")
    assert response.status_code == 200
    data = response.json()
    assert "week_start" in data
    assert "week_end" in data
    assert len(data["days"]) == 7

    # Check day structure
    for day in data["days"][:3]:
        assert day["phase_type"] == "type1"
    for day in data["days"][3:6]:
        assert day["phase_type"] == "type2"
    assert data["days"][6]["phase_type"] == "buffer"
