from pydantic import BaseModel, Field, model_validator
from typing import Optional, List, Literal, Dict
from datetime import date, time, datetime

# --- Task Type Models ---
class TaskTypeCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    slot_assignment: Literal["first_3_days", "last_3_days"]

class TaskTypeResponse(BaseModel):
    id: int
    name: str
    slot_assignment: Literal["first_3_days", "last_3_days"]

# --- Task Models ---
class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    type: Literal["type1", "type2"]
    complexity: Literal["simple", "complex"] = "simple"
    scheduled_date: date

class TaskStatusUpdate(BaseModel):
    status: Literal["pending", "done", "missed"]

class TaskCancelRequest(BaseModel):
    reason: Literal["health", "laziness", "urgent_work"]

class TaskCancelResponse(BaseModel):
    task_id: int
    status: str
    routed_to: Literal["sunday_buffer", "backlog"]
    rescheduled_date: Optional[date] = None
    message: str

class TaskResponse(BaseModel):
    id: int
    title: str
    type: Literal["type1", "type2"]
    complexity: Literal["simple", "complex"]
    parent_task_id: Optional[int] = None
    stage: Optional[Literal["plan", "perform", "learn"]] = None
    scheduled_date: date
    status: Literal["pending", "done", "missed"]
    is_sunday_buffer: bool = False
    is_non_negotiable: bool = False
    created_at: Optional[datetime] = None
    children: List["TaskResponse"] = []

# --- Schedule Models ---
class LockedSlot(BaseModel):
    name: str
    start_time: str
    end_time: str
    editable: bool = False

class DaySchedule(BaseModel):
    date: date
    day_name: str
    phase_type: Literal["type1", "type2", "buffer"]
    phase_name: Optional[str] = None
    is_holiday: bool = False
    locked_slots: List[LockedSlot] = []
    non_negotiables: List[TaskResponse] = []
    tasks: List[TaskResponse] = []
    sunday_buffer_count: int = 0

class ScheduleWeekResponse(BaseModel):
    week_start: date
    week_end: date
    days: List[DaySchedule]

# --- Habit Models ---
class HabitCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    kind: Literal["permanent", "occasional", "temporary"]
    active_from: date
    active_until: Optional[date] = None
    reminder_time: str = Field(..., pattern=r'^\d{2}:\d{2}:\d{2}$')

    @model_validator(mode="after")
    def validate_temporary_until(self):
        if self.kind == "temporary" and not self.active_until:
            raise ValueError("active_until is required for temporary habits")
        return self

class HabitResponse(BaseModel):
    id: int
    name: str
    kind: Literal["permanent", "occasional", "temporary"]
    active_from: date
    active_until: Optional[date] = None
    reminder_time: str
    created_at: Optional[datetime] = None

# --- System Alert Models ---
class SystemAlertResponse(BaseModel):
    id: int
    alert_type: str
    title: str
    message: str
    is_dismissed: bool
    created_at: datetime


# --- Comprehensive Comparative Analytics Models ---
class MetricComparison(BaseModel):
    current: float
    previous: float
    delta: float

class CategoryComparison(BaseModel):
    scheduled: int
    completed: int
    rate: float

class HabitKindConsistency(BaseModel):
    total_due: int
    completed: int
    rate: float

class ExecutionComparison(BaseModel):
    total_scheduled: MetricComparison
    completed_tasks: MetricComparison
    completion_rate: MetricComparison
    type1_current: CategoryComparison
    type1_previous: CategoryComparison
    type2_current: CategoryComparison
    type2_previous: CategoryComparison
    habit_permanent: MetricComparison
    habit_occasional: MetricComparison
    habit_temporary: MetricComparison

class BacklogComparison(BaseModel):
    coaching_backlogs_created: MetricComparison
    notes_misses: MetricComparison
    recall_misses: MetricComparison
    dpp_misses: MetricComparison
    total_nightly_misses: MetricComparison
    cumulative_backlog_total: int

class DisruptionReasonComparison(BaseModel):
    health: MetricComparison
    laziness: MetricComparison
    urgent_work: MetricComparison
    total_disruptions: MetricComparison

class RescheduleComparison(BaseModel):
    sunday_reschedule_count: MetricComparison
    overflow_carry_forward: MetricComparison
    reasons: DisruptionReasonComparison

class WeeklyComparativeAnalyticsData(BaseModel):
    week_start: date
    week_end: date
    prev_week_start: date
    prev_week_end: date
    execution: ExecutionComparison
    backlog: BacklogComparison
    reschedule: RescheduleComparison

class WeeklyAnalyticsResponse(BaseModel):
    unlocked: bool
    message: str
    pending_tasks_count: int
    data: Optional[WeeklyComparativeAnalyticsData] = None
