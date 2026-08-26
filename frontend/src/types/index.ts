export type TaskType = "type1" | "type2";
export type TaskComplexity = "simple" | "complex";
export type TaskStage = "plan" | "perform" | "learn";
export type TaskStatus = "pending" | "done" | "missed";
export type CancellationReason = "health" | "laziness" | "urgent_work";
export type HabitKind = "permanent" | "occasional" | "temporary";

export interface TaskTypeModel {
  id: number;
  name: string;
  slot_assignment: "first_3_days" | "last_3_days";
}

export interface TaskTypeCreatePayload {
  name: string;
  slot_assignment: "first_3_days" | "last_3_days";
}

export interface SystemAlert {
  id: number;
  alert_type: string;
  title: string;
  message: string;
  is_dismissed: boolean;
  created_at: string;
}


export interface Task {
  id: number;
  title: string;
  type: TaskType;
  complexity: TaskComplexity;
  parent_task_id?: number | null;
  stage?: TaskStage | null;
  scheduled_date: string;
  status: TaskStatus;
  is_sunday_buffer: boolean;
  is_non_negotiable: boolean;
  created_at?: string;
  children?: Task[];
}

export interface TaskCreatePayload {
  title: string;
  type: TaskType;
  complexity: TaskComplexity;
  scheduled_date: string;
}

export interface TaskCancelPayload {
  reason: CancellationReason;
}

export interface TaskCancelResponse {
  task_id: number;
  status: string;
  routed_to: "sunday_buffer" | "backlog";
  rescheduled_date?: string | null;
  message: string;
}

export interface LockedSlot {
  name: string;
  start_time: string;
  end_time: string;
  editable: boolean;
}

export interface DaySchedule {
  date: string;
  day_name: string;
  phase_type: "type1" | "type2" | "buffer";
  phase_name?: string;
  is_holiday: boolean;
  locked_slots: LockedSlot[];
  non_negotiables: Task[];
  tasks: Task[];
  sunday_buffer_count: number;
}

export interface ScheduleWeekResponse {
  week_start: string;
  week_end: string;
  days: DaySchedule[];
}

export interface Habit {
  id: number;
  name: string;
  kind: HabitKind;
  active_from: string;
  active_until?: string | null;
  reminder_time: string;
  created_at?: string;
}

export interface HabitCreatePayload {
  name: string;
  kind: HabitKind;
  active_from: string;
  active_until?: string | null;
  reminder_time: string;
}

export interface MetricComparison {
  current: number;
  previous: number;
  delta: number;
}

export interface CategoryComparison {
  scheduled: number;
  completed: number;
  rate: number;
}

export interface ExecutionComparison {
  total_scheduled: MetricComparison;
  completed_tasks: MetricComparison;
  completion_rate: MetricComparison;
  type1_current: CategoryComparison;
  type1_previous: CategoryComparison;
  type2_current: CategoryComparison;
  type2_previous: CategoryComparison;
  habit_permanent: MetricComparison;
  habit_occasional: MetricComparison;
  habit_temporary: MetricComparison;
}

export interface BacklogComparison {
  coaching_backlogs_created: MetricComparison;
  notes_misses: MetricComparison;
  recall_misses: MetricComparison;
  dpp_misses: MetricComparison;
  total_nightly_misses: MetricComparison;
  cumulative_backlog_total: number;
}

export interface DisruptionReasonComparison {
  health: MetricComparison;
  laziness: MetricComparison;
  urgent_work: MetricComparison;
  total_disruptions: MetricComparison;
}

export interface RescheduleComparison {
  sunday_reschedule_count: MetricComparison;
  overflow_carry_forward: MetricComparison;
  reasons: DisruptionReasonComparison;
}

export interface WeeklyComparativeAnalyticsData {
  week_start: string;
  week_end: string;
  prev_week_start: string;
  prev_week_end: string;
  execution: ExecutionComparison;
  backlog: BacklogComparison;
  reschedule: RescheduleComparison;
}

export interface WeeklyAnalyticsResponse {
  unlocked: boolean;
  message: string;
  pending_tasks_count: number;
  data?: WeeklyComparativeAnalyticsData | null;
}
