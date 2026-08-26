import urllib.request
import urllib.error
import json
from datetime import date, timedelta

BASE_URL = "http://127.0.0.1:8000/api"

def make_req(method, path, data=None):
    url = f"{BASE_URL}{path}"
    headers = {"Content-Type": "application/json"}
    body = json.dumps(data).encode("utf-8") if data is not None else None
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            status = resp.status
            content = resp.read().decode("utf-8")
            res_body = json.loads(content) if content else {}
            return status, res_body
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8")
        try:
            return e.code, json.loads(err_body)
        except Exception:
            return e.code, {"detail": err_body}

def test_analysis_flow():
    # Monday of active week
    mon = "2026-08-17"
    # 1. Initially 0 tasks -> Unlocked with 0.0% rates
    st, an = make_req("GET", f"/analytics/weekly?date={mon}")
    assert st == 200 and an["unlocked"] == True
    assert an["data"]["execution"]["completion_rate"]["current"] == 0.0
    print("[OK] Empty state analytics unlocked with 0.0% rate")

    # 2. Create complex task on Monday -> Split into Mon, Tue, Wed (all in same week)
    st, task = make_req("POST", "/tasks", {"title": "Test Complex", "type": "type1", "complexity": "complex", "scheduled_date": mon})
    assert st == 201
    
    # 3. Analytics is now locked because 3 PPL tasks are pending
    st, an = make_req("GET", f"/analytics/weekly?date={mon}")
    assert st == 200 and an["unlocked"] == False
    assert an["pending_tasks_count"] == 3
    print(f"[OK] Analytics correctly locked: {an['pending_tasks_count']} tasks pending")

    # 4. Mark all 3 children done
    children = task["children"]
    for c in children:
        st, _ = make_req("PATCH", f"/tasks/{c['id']}/status", {"status": "done"})
        assert st == 200

    # 5. Analytics unlocks automatically!
    st, an = make_req("GET", f"/analytics/weekly?date={mon}")
    assert st == 200 and an["unlocked"] == True
    assert an["data"]["execution"]["completed_tasks"]["current"] == 3.0
    assert an["data"]["execution"]["total_scheduled"]["current"] == 3.0
    assert an["data"]["execution"]["completion_rate"]["current"] == 100.0
    print("[OK] Analytics unlocked with 100% completion rate!")

    # Clean up tasks
    make_req("DELETE", f"/tasks/{task['id']}")
    print("\nALL ANALYSIS LOGIC TESTS PASSED 100%!")

if __name__ == "__main__":
    test_analysis_flow()
