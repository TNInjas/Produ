import pytest
from datetime import date, timedelta

def test_create_simple_task(client):
    today = date.today()
    payload = {
        "title": "Quantum Physics Notes Revision",
        "type": "type1",
        "complexity": "simple",
        "scheduled_date": today.isoformat()
    }
    response = client.post("/api/tasks", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == payload["title"]
    assert data["type"] == "type1"
    assert data["complexity"] == "simple"
    assert data["parent_task_id"] is None
    assert data["stage"] is None
    assert data["status"] == "pending"

def test_create_complex_task_ppl_split(client):
    today = date.today()
    monday = today - timedelta(days=today.weekday())
    payload = {
        "title": "Raft Consensus Protocol Engine",
        "type": "type2",
        "complexity": "complex",
        "scheduled_date": (monday + timedelta(days=3)).isoformat()
    }
    response = client.post("/api/tasks", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == payload["title"]
    assert data["complexity"] == "complex"
    
    children = data.get("children", [])
    assert len(children) == 3
    
    expected_stages = ["plan", "perform", "learn"]
    for idx, child in enumerate(children):
        assert child["stage"] == expected_stages[idx]
        assert child["parent_task_id"] == data["id"]
        assert child["type"] == "type2"
        assert child["complexity"] == "complex"
        assert expected_stages[idx].capitalize() in child["title"]

def test_update_task_status(client):
    today = date.today()
    create_res = client.post("/api/tasks", json={
        "title": "Algorithms Practice",
        "type": "type1",
        "complexity": "simple",
        "scheduled_date": today.isoformat()
    })
    assert create_res.status_code == 201
    task_id = create_res.json()["id"]

    # Mark done
    r_done = client.patch(f"/api/tasks/{task_id}/status", json={"status": "done"})
    assert r_done.status_code == 200
    assert r_done.json()["status"] == "done"

    # Mark missed
    r_missed = client.patch(f"/api/tasks/{task_id}/status", json={"status": "missed"})
    assert r_missed.status_code == 200
    assert r_missed.json()["status"] == "missed"

    # Mark pending
    r_pending = client.patch(f"/api/tasks/{task_id}/status", json={"status": "pending"})
    assert r_pending.status_code == 200
    assert r_pending.json()["status"] == "pending"
