**3-2-1 OS: Architectural Development Plan**

Revised for precision — schema, API contract, security, and deployment made explicit

# 1. Description and Complete Context of the App

The 3-2-1 OS is a single-user, locally-hosted productivity and execution engine that manages academic preparation, long-term technical growth, and daily habits. Unlike a generic to-do list, it operationalizes a fixed methodology: it enforces capacity limits, protects recovery time, and programmatically routes real-world disruptions rather than letting the user manually reshuffle a calendar.

This revision keeps the original six-phase structure and technology choices intact, and adds the layer that was previously assumed rather than specified: exact schema, exact endpoints, an explicit auth/security posture, and a concrete deployment mechanism. Nothing in the original scope is removed.

## Core System Behaviors

- Weekly Phasing: Type 1 (Deadlines/Academics) is scheduled Mon-Wed; Type 2 (Growth/Projects) is scheduled Thu-Sat.
- Intelligent Task Handling: simple tasks are scheduled directly; complex projects auto-split into a 3-day Plan → Perform → Learn cycle, each sub-task carrying a parent_task_id back to the original.
- Hardcoded Academic Locks: 17:00-20:45 (Coaching) and 21:00-22:00 (Revision) are immovable unless the day is flagged is_holiday. Nightly non-negotiables (Notes, Recall, DPP) cannot be deleted, only marked complete or logged as missed.
- Cancellation & Reschedule Matrix: disruptions are tagged Health, Laziness, or Urgent Work. Health and Urgent Work route the displaced task to the Sunday buffer (hard cap: 3 tasks); Laziness logs a coaching backlog entry instead of granting a reschedule slot — this asymmetry is the actual rule and must be enforced server-side, not just in the UI.
- Habit Engine: Permanent, Occasional, and Temporary habits, each evaluated on a schedule and dispatched via Gmail SMTP.
- Gated Analytics: the weekly comparative review is locked until 100% of that week's tasks are resolved (completed or explicitly logged as missed — not merely rescheduled).
Note: The original document listed these behaviors but did not specify which are enforced by the backend versus assumed by the UI. Every rule above is a backend invariant: the API must reject a request that would violate it (e.g., a 4th Sunday task), not merely discourage it in the interface.

# 2. Phase-by-Phase Plan

## Phase 1 — Architecture (no code written)

- Finalize the ER model below (Section 5) — this replaces "map out the schema" as a concrete deliverable.
- Finalize the API contract below (Section 6) — every endpoint, payload, and status code fixed before Phase 4 begins.
- Flowchart edge cases explicitly: 4th Sunday task, analytics-lock bypass attempt, cancel-task-but-keep-coaching, holiday flag applied retroactively to a locked slot.
- React component tree: Dashboard → WeekView → { TaskCard, HabitCard, NightlyChecklist }; Analytics → { CompletionBarChart, DisruptionDonut, BacklogTrend }; Modals → { CancelTaskModal, HabitDrawer }.
## Phase 2 — Foundations

- Repository: monorepo with /backend and /frontend, or two repos — decide before scaffolding, since CI and .env layout differ.
- Backend scaffold: FastAPI app, CORS restricted to the local frontend origin (e.g. http://localhost:5173), environment variables loaded via python-dotenv, connection pool via mysql.connector.pooling.MySQLConnectionPool.
- Frontend scaffold: React via Vite, Tailwind CSS, Shadcn UI, Recharts.
- Database: DDL scripts (Section 5) executed against a local MySQL 8.x instance; scripts checked into version control under /db/migrations, applied in numbered order — not run ad hoc.
## Phase 3 — Frontend

- Core UI: Navigation, Category Badges, Task Cards, Nightly Checklist — all Shadcn-based.
- Forms/Modals: Habit Creation drawer; Task Cancellation modal implementing the Health/Laziness/Urgent Work routing from Section 1 (client-side validation only — the server re-validates independently).
- State/API: fetch/Axios against the FastAPI backend; explicit loading and error-boundary states for every network call, since a silent failure on a locked schedule slot is worse than a visible one.
- Analytics Dashboard: grouped bar chart (completion), donut (disruption reasons), metric cards (backlog) — rendered only when GET /analytics/weekly returns unlocked: true.
## Phase 4 — Backend and Business Logic

- CRUD via mysql-connector-python, parameterized queries only (no string-built SQL, to close the SQL-injection gap the original document didn't address).
- Sunday buffer: server-side count check before insert; reject with 409 Conflict if the buffer already holds 3 tasks.
- Coaching backlog: incremented only on Laziness-tagged cancellations; Health and Urgent Work never touch the backlog counter.
- Plan → Perform → Learn: complex-task creation is a single transaction that inserts 3 child rows or none — partial generation must not be possible.
- Analytics lock: computed server-side from task completion state at request time, never cached as a stored boolean the client could stale-read.
- Habit dispatcher: APScheduler background job (interval, not cron) evaluating active habits; aiosmtplib sends via Gmail SMTP with app-password auth (see Section 7); a sent-log table prevents duplicate sends on scheduler restart.
## Phase 5 — Testing

- Unit tests: pytest for backend rule engines (Sunday cap, backlog logic, PPL generation, analytics gate) — each edge case in Phase 1's flowchart becomes a test case.
- Integration tests: exercise the actual API contract from Section 6 against a disposable test database, not mocks, so schema drift is caught.
- Frontend: verify UI state reflects DB state without manual refresh — requires either polling or an explicit refetch-after-mutation pattern (decide which; this was unspecified in the original).
- Notification testing: assert exactly one email per due habit per evaluation window, across Permanent/Occasional/Temporary types.
## Phase 6 — Deployment

- Backend served by Uvicorn, kept alive as an OS-managed service rather than a manually-started process — systemd unit on Linux, launchd plist on macOS, or NSSM/Task Scheduler on Windows. Pick one based on the actual host OS and document it; "run Uvicorn" alone does not survive a reboot.
- Frontend: npm run build, served as static files either by the same origin via a lightweight static server or a reverse proxy (nginx/Caddy) in front of Uvicorn — needed to keep the CORS surface in Phase 2 accurate.
- .env files excluded from version control (.gitignore), MySQL credentials and Gmail app password stored there, not in source.
# 3. Requirements and Technology Stack

## Frontend: React + Shadcn + Recharts

- React (Vite build) — reactive UI layer; manages state transitions and async calls to the backend.
- Shadcn UI + Tailwind CSS — accessible, unstyled components copied into the codebase for full styling control.
- Recharts — renders the donut, bar, and trend visualizations for the Weekly Analysis view from the JSON shape defined in Section 6.
## Backend: FastAPI + mysql-connector-python

- FastAPI — async-native, Pydantic-validated request/response models, auto-generated OpenAPI docs at /docs for contract verification against Section 6.
- mysql-connector-python — raw parameterized SQL rather than an ORM, for granular control over the weekly-delta calculations; pooled connections to avoid per-request connect overhead.
- APScheduler + aiosmtplib — in-process background scheduling and async SMTP dispatch for the Habit Engine.
## Database: MySQL 8.x, local

- Local instance for zero-latency, single-user use; InnoDB engine for foreign-key enforcement.
- Daily logical backup (mysqldump) to a separate directory — not specified in the original document, and a single local database with no backup is a real data-loss risk for something tracking months of habit and academic history.
# 4. Filled-In Detail (previously unspecified)

The sections below are new. They convert the four categories in Phase 1 ("design the schema," "define the API contract," "map the logic," "plan the component tree") from task labels into artifacts that Phase 4 can be built against directly.

## 5. Database Schema (core tables)

Field names and types below are a working baseline — adjust as Phase 1 review surfaces edge cases, but do not start Phase 4 coding until this table is frozen.

### tasks

**Field**

**Type / Constraint**

**Purpose**

**id**

**INT PK AUTO_INCREMENT**

**Primary key**

**title**

**VARCHAR(200) NOT NULL**

**Task name**

**type**

**ENUM('type1','type2') NOT NULL**

**Academic vs. Growth**

**complexity**

**ENUM('simple','complex') NOT NULL**

**Determines PPL auto-split**

**parent_task_id**

**INT NULL, FK → tasks.id**

**Links PPL sub-tasks to parent**

**stage**

**ENUM('plan','perform','learn') NULL**

**Set only for complex sub-tasks**

**scheduled_date**

**DATE NOT NULL**

**Assigned day**

**status**

**ENUM('pending','done','missed') NOT NULL DEFAULT 'pending'**

**Drives analytics gate**

**is_sunday_buffer**

**BOOLEAN NOT NULL DEFAULT FALSE**

**Marks Sunday-buffer occupancy for the 3-task cap**

### cancellations

**Field**

**Type / Constraint**

**Purpose**

**id**

**INT PK AUTO_INCREMENT**

**Primary key**

**task_id**

**INT NOT NULL, FK → tasks.id**

**Task being cancelled**

**reason**

**ENUM('health','laziness','urgent_work') NOT NULL**

**Drives routing logic**

**routed_to**

**ENUM('sunday_buffer','backlog') NOT NULL**

**Outcome of the routing rule**

**created_at**

**DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP**

**Audit trail for weekly disruption analytics**

### habits

**Field**

**Type / Constraint**

**Purpose**

**id**

**INT PK AUTO_INCREMENT**

**Primary key**

**name**

**VARCHAR(150) NOT NULL**

**Habit name**

**kind**

**ENUM('permanent','occasional','temporary') NOT NULL**

**Governs dispatcher evaluation rule**

**active_from**

**DATE NOT NULL**

**Start date**

**active_until**

**DATE NULL**

**End date; required for temporary habits**

**reminder_time**

**TIME NOT NULL**

**Local time the dispatcher checks against**

### habit_send_log

**Field**

**Type / Constraint**

**Purpose**

**id**

**INT PK AUTO_INCREMENT**

**Primary key**

**habit_id**

**INT NOT NULL, FK → habits.id**

**Habit sent**

**sent_for_date**

**DATE NOT NULL**

**Idempotency key — prevents duplicate sends per day**

**sent_at**

**DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP**

**Actual send timestamp**

Note: A UNIQUE constraint on (habit_id, sent_for_date) in habit_send_log is what actually prevents the duplicate-email bug the original document names as a Phase 5 test case without naming its fix.

## 6. API Contract (representative endpoints)

**Method & Path**

**Request body**

**Response / status**

**POST /tasks**

**{title, type, complexity, scheduled_date}**

**201 + task object; complex tasks return 3 child rows in one transaction**

**POST /tasks/{id}/cancel**

**{reason}**

**200 + {routed_to}; 409 if reason=health/urgent and Sunday buffer already has 3 tasks**

**GET /schedule/week/{date}**

**—**

**200 + tasks grouped by day, with locked slots (17:00–20:45, 21:00–22:00) flagged non-editable**

**POST /habits**

**{name, kind, active_from, active_until?, reminder_time}**

**201 + habit object; 422 if kind=temporary and active_until is missing**

**GET /analytics/weekly**

**—**

**200 + {unlocked: bool, ...}; body only populated when unlocked is true**

Note: Every response above uses a real HTTP status to signal rule violations (409, 422) rather than a 200 with an error string in the body — this is what lets the frontend's error boundaries (Phase 3) work generically instead of parsing custom error shapes per endpoint.

## 7. Security and Environment Configuration

- Gmail SMTP: use a Google App Password (not the account password), stored only in .env, never logged.
- Single-user app, no external network exposure: FastAPI bound to 127.0.0.1, not 0.0.0.0, so it isn't reachable off the host.
- MySQL: dedicated app-only user with privileges scoped to the 3-2-1 OS database, not the MySQL root account.
- All SQL via parameterized queries (mysql-connector-python's cursor.execute(query, params)) — no f-string/format SQL construction, anywhere.
## 8. Deployment Mechanism (concrete)

- Linux: systemd unit files for uvicorn (backend) and the static file server (frontend build); enable on boot with systemctl enable.
- macOS: launchd .plist under ~/Library/LaunchAgents for the same two processes.
- Windows: NSSM-wrapped services, or Task Scheduler entries set to run at logon.
- Backup: cron/launchd/Task-Scheduler job running mysqldump nightly to a separate local directory (or external drive), retained on a simple rolling window (e.g. last 14 days).
# 5. What's Still Open

This revision fills in the gaps that block Phase 4 and Phase 6. Two decisions are still genuinely yours to make, not mine — I don't have enough information to pick for you:

- Repo layout: monorepo vs. two repos (affects CI setup in Phase 2).
- Frontend refresh strategy: polling vs. refetch-after-mutation (affects Phase 5's frontend-backend alignment tests).
