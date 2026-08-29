import axios from "axios";
import type {
  ScheduleWeekResponse,
  Task,
  TaskCreatePayload,
  TaskCancelPayload,
  TaskCancelResponse,
  Habit,
  HabitCreatePayload,
  WeeklyAnalyticsResponse,
  TaskTypeModel,
  TaskTypeCreatePayload,
  SystemAlert,
} from "../types";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

export const api = {
  // Task Types
  getTaskTypes: async (): Promise<TaskTypeModel[]> => {
    const res = await apiClient.get<TaskTypeModel[]>("/task-types");
    return res.data;
  },
  upsertTaskType: async (payload: TaskTypeCreatePayload): Promise<TaskTypeModel> => {
    const res = await apiClient.post<TaskTypeModel>("/task-types", payload);
    return res.data;
  },

  // Schedule
  getWeekSchedule: async (dateStr: string): Promise<ScheduleWeekResponse> => {
    const res = await apiClient.get<ScheduleWeekResponse>(`/schedule/week/${dateStr}`);
    return res.data;
  },

  // Tasks
  createTask: async (payload: TaskCreatePayload): Promise<Task> => {
    const res = await apiClient.post<Task>("/tasks", payload);
    return res.data;
  },
  updateTaskStatus: async (
    taskId: number,
    status: "pending" | "done" | "missed"
  ): Promise<Task> => {
    const res = await apiClient.patch<Task>(`/tasks/${taskId}/status`, { status });
    return res.data;
  },
  cancelTask: async (
    taskId: number,
    payload: TaskCancelPayload
  ): Promise<TaskCancelResponse> => {
    const res = await apiClient.post<TaskCancelResponse>(
      `/tasks/${taskId}/cancel`,
      payload
    );
    return res.data;
  },

  // Habits
  getHabits: async (): Promise<Habit[]> => {
    const res = await apiClient.get<Habit[]>("/habits");
    return res.data;
  },
  createHabit: async (payload: HabitCreatePayload): Promise<Habit> => {
    const res = await apiClient.post<Habit>("/habits", payload);
    return res.data;
  },

  // Analytics
  getWeeklyAnalytics: async (dateStr: string): Promise<WeeklyAnalyticsResponse> => {
    const res = await apiClient.get<WeeklyAnalyticsResponse>(
      `/analytics/weekly?date=${dateStr}`
    );
    return res.data;
  },

  // Delete operations
  deleteTask: async (taskId: number): Promise<void> => {
    await apiClient.delete(`/tasks/${taskId}`);
  },
  deleteHabit: async (habitId: number): Promise<void> => {
    await apiClient.delete(`/habits/${habitId}`);
  },
  deleteTaskType: async (typeId: number): Promise<void> => {
    await apiClient.delete(`/task-types/${typeId}`);
  },

  // System Alerts & Instant Retry
  getAlerts: async (): Promise<SystemAlert[]> => {
    const res = await apiClient.get<SystemAlert[]>("/alerts");
    return res.data;
  },
  dismissAlert: async (alertId: number): Promise<void> => {
    await apiClient.post(`/alerts/${alertId}/dismiss`);
  },
  retryHabits: async (): Promise<{ status: string; retried_count: number; message: string }> => {
    const res = await apiClient.post<{ status: string; retried_count: number; message: string }>("/alerts/retry-habits");
    return res.data;
  },

  // Health Check / Warmup Probe
  checkHealth: async (): Promise<{ status: string; database: string }> => {
    const res = await apiClient.get<{ status: string; database: string }>("/health", { timeout: 8000 });
    return res.data;
  },
};
