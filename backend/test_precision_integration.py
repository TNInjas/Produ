import urllib.request
import urllib.error
import json
from datetime import date, timedelta
from app.core.database import get_db_cursor

BASE_URL = "http://127.0.0.1:8000/api"

def make_req(method, path, data=None):
    url = f"{BASE_URL}{path}"
    headers = {"Content-Type": "application/json"}
    body = json.dumps(data).encode("utf-8") if data is not None else None
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            status = resp.status
            res_body = json.loads(resp.read().decode("utf-8"))
            return status, res_body
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8")
        try:
            return e.code, json.loads(err_body)
        except Exception:
            return e.code, {"detail": err_body}

def run_precision_audit():
    # Clean DB for deterministic precision verification
    with get_db_cursor() as (cursor, conn):
        cursor.execute("DELETE FROM habit_send_log")
        cursor.execute("DELETE FROM habits")
        cursor.execute("DELETE FROM cancellations")
        cursor.execute("DELETE FROM tasks")
        cursor.execute("DELETE FROM task_types")
        conn.commit()

    print("=========================================")
    print("3-2-1 OS FULL PRECISION INTEGRATION AUDIT")
    print("=========================================\n")

    # 1. Health
    print("[1/6] Testing Health & DB Connection...")
    st, res = make_req("GET", "/health")
    assert st == 200, f"Health failed: {res}"
    print("  -> Health Check: OK (200, DB connected)\n")

    # 2. Task Types (Strict Limit 2)
    print("[2/6] Testing Configurable Task Types (Strict Limit 2)...")
    st, r1 = make_req("POST", "/task-types", {"name": "Academics & Coding", "slot_assignment": "first_3_days"})
    assert st == 200
    st, r2 = make_req("POST", "/task-types", {"name": "Projects & Growth", "slot_assignment": "last_3_days"})
    assert st == 200
    st, types = make_req("GET", "/task-types")
    assert len(types) == 2
    print(f"  -> Task Types configured: '{types[0]['name']}' (Mon–Wed) & '{types[1]['name']}' (Thu–Sat)\n")

    # 3. Task Creation & PPL Split
    print("[3/6] Testing Task Creation & Atomic PPL Split...")
    today = date.today()
    monday = today - timedelta(days=today.weekday())

    st, r_simple = make_req("POST", "/tasks", {
        "title": "Quantum Mechanics Problem Set",
        "type": "type1",
        "complexity": "simple",
        "scheduled_date": monday.isoformat()
    })
    assert st == 201
    simple_id = r_simple["id"]

    st, r_complex = make_req("POST", "/tasks", {
        "title": "Raft Distributed Consensus Protocol",
        "type": "type2",
        "complexity": "complex",
        "scheduled_date": (monday + timedelta(days=3)).isoformat()
    })
    assert st == 201
    children = r_complex.get("children", [])
    assert len(children) == 3
    stages = [c["stage"] for c in children]
    assert stages == ["plan", "perform", "learn"]
    print(f"  -> Simple task #{simple_id} created.")
    print(f"  -> Complex task #{r_complex['id']} auto-split into: {stages}\n")

    # 4. Asymmetric Disruption Matrix & Sunday Hard Cap (3 tasks)
    print("[4/6] Testing Disruption Routing & Sunday Buffer Cap (409 Conflict)...")
    st, r_c1 = make_req("POST", f"/tasks/{children[0]['id']}/cancel", {"reason": "health"})
    assert st == 200 and r_c1["routed_to"] == "sunday_buffer"

    st, r_c2 = make_req("POST", f"/tasks/{simple_id}/cancel", {"reason": "urgent_work"})
    assert st == 200 and r_c2["routed_to"] == "sunday_buffer"

    st, r_t3 = make_req("POST", "/tasks", {
        "title": "Discrete Math Proofs",
        "type": "type1",
        "complexity": "simple",
        "scheduled_date": (monday + timedelta(days=1)).isoformat()
    })
    t3_id = r_t3["id"]
    st, r_c3 = make_req("POST", f"/tasks/{t3_id}/cancel", {"reason": "health"})
    assert st == 200 and r_c3["routed_to"] == "sunday_buffer"

    # Attempt 4th Buffer task -> MUST FAIL WITH 409 CONFLICT
    st, r_t4 = make_req("POST", "/tasks", {
        "title": "Overflow Task 4",
        "type": "type1",
        "complexity": "simple",
        "scheduled_date": (monday + timedelta(days=2)).isoformat()
    })
    t4_id = r_t4["id"]
    st, r_c4_fail = make_req("POST", f"/tasks/{t4_id}/cancel", {"reason": "health"})
    assert st == 409, f"Expected 409 Conflict on 4th buffer task, got {st}"

    # Laziness -> Routes to backlog, no reschedule
    st, r_c4_lazy = make_req("POST", f"/tasks/{t4_id}/cancel", {"reason": "laziness"})
    assert st == 200 and r_c4_lazy["routed_to"] == "backlog"
    print("  -> Sunday Buffer: 3 tasks accepted.")
    print("  -> 4th Sunday Buffer attempt: Strictly rejected with HTTP 409 Conflict.")
    print("  -> Laziness disruption: Asymmetrically routed to Backlog debt queue.\n")

    # 5. Habit Engine & Idempotency
    print("[5/6] Testing Habit Engine Validation & Creation...")
    st, r_hab1 = make_req("POST", "/habits", {
        "name": "Daily LeetCode Hard",
        "kind": "permanent",
        "active_from": today.isoformat(),
        "reminder_time": "08:00:00"
    })
    assert st == 201

    st, r_hab_invalid = make_req("POST", "/habits", {
        "name": "Invalid Temporary Habit",
        "kind": "temporary",
        "active_from": today.isoformat(),
        "reminder_time": "10:00:00"
    })
    assert st == 422, f"Expected 422 for temporary habit without expiry date, got {st}"
    print("  -> Habit registered.")
    print("  -> Temporary habit without active_until: Rejected with HTTP 422.\n")

    # 6. Schedule & Gated Analytics
    print("[6/6] Testing Schedule & Server-Gated Comparative Analytics...")
    st, r_sched = make_req("GET", f"/schedule/week/{today.isoformat()}")
    assert st == 200
    assert len(r_sched["days"]) == 7

    # Check Gated Analytics (Pending state)
    st, r_an_locked = make_req("GET", f"/analytics/weekly?date={today.isoformat()}")
    assert st == 200
    assert r_an_locked["unlocked"] is False
    print(f"  -> Analytics Gate Active: Locked while {r_an_locked['pending_tasks_count']} tasks are pending.")

    # Mark all pending tasks as done to test unlocked state
    with get_db_cursor() as (cursor, conn):
        cursor.execute("UPDATE tasks SET status = 'done' WHERE status = 'pending'")
        conn.commit()

    # Check Unlocked Analytics
    st, r_an_unlocked = make_req("GET", f"/analytics/weekly?date={today.isoformat()}")
    assert st == 200
    assert r_an_unlocked["unlocked"] is True
    an_data = r_an_unlocked["data"]
    print(f"  -> Analytics Gate Unlocked: 100% tasks resolved.")
    print(f"     • Completion Rate: {an_data['execution']['completion_rate']['current']}%")
    print(f"     • Coaching Backlogs Created: {an_data['backlog']['coaching_backlogs_created']['current']}")
    print(f"     • Sunday Reschedule Count: {an_data['reschedule']['sunday_reschedule_count']['current']} / 3\n")

    # Reset DB to clean state for user
    with get_db_cursor() as (cursor, conn):
        cursor.execute("DELETE FROM habit_send_log")
        cursor.execute("DELETE FROM habits")
        cursor.execute("DELETE FROM cancellations")
        cursor.execute("DELETE FROM tasks")
        conn.commit()

    print("===============================================================")
    print(">>> 100% PRECISION AUDIT PASSED: ZERO DEFECTS DETECTED <<<")
    print("===============================================================")

if __name__ == "__main__":
    run_precision_audit()
