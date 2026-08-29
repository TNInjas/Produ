from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging
from app.core.config import settings
from app.core.database import init_db_pool
from app.api.tasks import router as tasks_router
from app.api.schedule import router as schedule_router
from app.api.habits import router as habits_router
from app.api.analytics import router as analytics_router
from app.api.task_types import router as task_types_router
from app.api.alerts import router as alerts_router
from app.core.scheduler import start_scheduler, stop_scheduler

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("three_two_one_os")

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing 3-2-1 OS Backend Services...")
    init_db_pool()
    start_scheduler()
    yield
    stop_scheduler()
    logger.info("Shutting down 3-2-1 OS Backend Services...")

app = FastAPI(
    title="3-2-1 OS Execution Engine",
    version="1.0.0",
    lifespan=lifespan
)

origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]
if settings.FRONTEND_ORIGIN:
    for o in settings.FRONTEND_ORIGIN.split(","):
        cleaned = o.strip().rstrip("/")
        if cleaned and cleaned not in origins:
            origins.append(cleaned)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=r"https://.*\.onrender\.com",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(tasks_router)
app.include_router(schedule_router)
app.include_router(habits_router)
app.include_router(analytics_router)
app.include_router(task_types_router)
app.include_router(alerts_router)

@app.get("/")
def read_root():
    return {
        "app": "3-2-1 OS",
        "status": "online",
        "version": "1.0.0"
    }

@app.get("/api/health")
def health_check():
    try:
        from app.core.database import get_db_cursor
        with get_db_cursor() as (cursor, conn):
            cursor.execute("SELECT 1")
            cursor.fetchone()
        return {"status": "healthy", "database": "connected"}
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        from fastapi.responses import JSONResponse
        return JSONResponse(
            status_code=503,
            content={"status": "unhealthy", "database": "disconnected", "error": "Database connection error"}
        )
