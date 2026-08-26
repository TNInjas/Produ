from fastapi.testclient import TestClient
from app.core.database import get_db_cursor
from app.core.scheduler import record_dispatch_failure, record_dispatch_success

def test_alerts_api_and_retry(client: TestClient):
    # 1. Record a simulated dispatch failure
    record_dispatch_failure(habit_id=999, habit_name="Morning Yoga", error_msg="Connection timed out")

    # 2. Query alerts API
    res = client.get("/api/alerts")
    assert res.status_code == 200
    alerts = res.json()
    assert len(alerts) >= 1
    yoga_alert = next((a for a in alerts if "Morning Yoga" in a["title"]), None)
    assert yoga_alert is not None
    assert yoga_alert["is_dismissed"] is False

    # 3. Dismiss alert
    dismiss_res = client.post(f"/api/alerts/{yoga_alert['id']}/dismiss")
    assert dismiss_res.status_code == 200

    # 4. Confirm it no longer appears in active alerts
    res_after = client.get("/api/alerts")
    assert next((a for a in res_after.json() if a["id"] == yoga_alert["id"]), None) is None
