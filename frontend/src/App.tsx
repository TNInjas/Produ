import { useState, useRef, useEffect } from "react";
import { QueryClient, QueryClientProvider, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Header } from "./components/Header";
import { WeekView } from "./components/week/WeekView";
import { HabitsView } from "./components/habits/HabitsView";
import { AnalyticsView } from "./components/analytics/AnalyticsView";
import { CreateTaskModal } from "./components/modals/CreateTaskModal";
import { CreateTypeModal } from "./components/modals/CreateTypeModal";
import { CancelTaskModal } from "./components/modals/CancelTaskModal";
import { CreateHabitModal } from "./components/modals/CreateHabitModal";
import { api } from "./lib/api";
import type { CancellationReason, HabitCreatePayload, Task, TaskComplexity, TaskType, TaskTypeCreatePayload } from "./types";
import { Check, AlertTriangle, X, RotateCw, AlertCircle, Loader2, Sparkles, Server } from "lucide-react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const formatDateToStr = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function MainDashboard() {
  const [currentDate, setCurrentDate] = useState<Date>(() => {
    const saved = sessionStorage.getItem("three_two_one_os_date");
    if (saved) {
      const match = saved.match(/^\d{4}-\d{2}-\d{2}$/);
      if (match) {
        return new Date(saved + "T00:00:00");
      }
      const parsed = new Date(saved);
      if (!isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  });

  const updateCurrentDate = (newDate: Date) => {
    setCurrentDate(newDate);
    sessionStorage.setItem("three_two_one_os_date", formatDateToStr(newDate));
  };

  const [activeTab, setActiveTab] = useState<"schedule" | "habits" | "analytics">("schedule");

  const [isCreateTypeOpen, setIsCreateTypeOpen] = useState(false);
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [selectedQuickDate, setSelectedQuickDate] = useState<string | undefined>(undefined);
  const [taskToCancel, setTaskToCancel] = useState<Task | null>(null);
  const [isCreateHabitOpen, setIsCreateHabitOpen] = useState(false);

  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  };

  const client = useQueryClient();
  const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`;

  const taskTypesQuery = useQuery({
    queryKey: ["task-types"],
    queryFn: () => api.getTaskTypes(),
  });

  const scheduleQuery = useQuery({
    queryKey: ["schedule", dateStr],
    queryFn: () => api.getWeekSchedule(dateStr),
  });

  const habitsQuery = useQuery({
    queryKey: ["habits"],
    queryFn: () => api.getHabits(),
  });

  const analyticsQuery = useQuery({
    queryKey: ["analytics", dateStr],
    queryFn: () => api.getWeeklyAnalytics(dateStr),
  });

  const alertsQuery = useQuery({
    queryKey: ["alerts"],
    queryFn: () => api.getAlerts(),
    refetchInterval: 15000, // Check for background alerts every 15s
  });

  const dismissAlertMutation = useMutation({
    mutationFn: (alertId: number) => api.dismissAlert(alertId),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["alerts"] });
    },
  });

  const retryHabitsMutation = useMutation({
    mutationFn: () => api.retryHabits(),
    onSuccess: (res) => {
      client.invalidateQueries({ queryKey: ["alerts"] });
      client.invalidateQueries({ queryKey: ["habits"] });
      showToast(res.message);
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || "Retry failed", "error");
    },
  });

  const upsertTypeMutation = useMutation({
    mutationFn: (data: TaskTypeCreatePayload) => api.upsertTaskType(data),
    onSuccess: (type) => {
      client.invalidateQueries({ queryKey: ["task-types"] });
      client.invalidateQueries({ queryKey: ["schedule"] });
      client.invalidateQueries({ queryKey: ["analytics"] });
      showToast(`Type category "${type.name}" assigned to ${type.slot_assignment === "first_3_days" ? "Mon–Wed" : "Thu–Sat"}.`);
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || "Failed to save task type", "error");
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ taskId, status }: { taskId: number; status: "pending" | "done" | "missed" }) =>
      api.updateTaskStatus(taskId, status),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["schedule"] });
      client.invalidateQueries({ queryKey: ["analytics"] });
      showToast("Task status updated.");
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || "Failed to update status", "error");
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: (data: { title: string; type: TaskType; complexity: TaskComplexity; scheduled_date: string }) =>
      api.createTask(data),
    onSuccess: (task) => {
      if (task.scheduled_date) {
        updateCurrentDate(new Date(task.scheduled_date + "T00:00:00"));
      }
      client.invalidateQueries({ queryKey: ["schedule"] });
      client.invalidateQueries({ queryKey: ["analytics"] });
      showToast(
        task.complexity === "complex"
          ? "Complex task split into 3-day PPL sequence!"
          : "Task scheduled successfully."
      );
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || "Failed to create task", "error");
    },
  });

  const cancelTaskMutation = useMutation({
    mutationFn: ({ taskId, reason }: { taskId: number; reason: CancellationReason }) =>
      api.cancelTask(taskId, { reason }),
    onSuccess: (res) => {
      client.invalidateQueries({ queryKey: ["schedule"] });
      client.invalidateQueries({ queryKey: ["analytics"] });
      showToast(res.message);
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || "Failed to cancel task", "error");
    },
  });

  const createHabitMutation = useMutation({
    mutationFn: (data: HabitCreatePayload) => api.createHabit(data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["habits"] });
      client.invalidateQueries({ queryKey: ["analytics"] });
      showToast("Habit registered successfully.");
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || "Failed to create habit", "error");
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (taskId: number) => api.deleteTask(taskId),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["schedule"] });
      client.invalidateQueries({ queryKey: ["analytics"] });
      showToast("Task deleted.");
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || "Failed to delete task", "error");
    },
  });

  const deleteTaskTypeMutation = useMutation({
    mutationFn: (typeId: number) => api.deleteTaskType(typeId),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["task-types"] });
      client.invalidateQueries({ queryKey: ["schedule"] });
      client.invalidateQueries({ queryKey: ["analytics"] });
      showToast("Task type removed.");
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || "Failed to delete task type", "error");
    },
  });

  const deleteHabitMutation = useMutation({
    mutationFn: (habitId: number) => api.deleteHabit(habitId),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["habits"] });
      client.invalidateQueries({ queryKey: ["analytics"] });
      showToast("Habit deleted.");
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || "Failed to delete habit", "error");
    },
  });

  const handleNavigateWeek = (offsetWeeks: number) => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + offsetWeeks * 7);
    updateCurrentDate(newDate);
  };

  const handleResetToToday = () => {
    updateCurrentDate(new Date());
  };

  const handleQuickAddTask = (targetDate: string) => {
    setSelectedQuickDate(targetDate);
    setIsCreateTaskOpen(true);
  };

  return (
    <div className="min-h-screen bg-background text-primary flex flex-col font-sans">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-xl border text-xs font-semibold transition-all ${
            toast.type === "success"
              ? "bg-primary border-primary text-on-primary"
              : "bg-error border-error text-on-primary"
          }`}
        >
          {toast.type === "success" ? (
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" />
          )}
          <span>{toast.message}</span>
          <button onClick={() => setToast(null)} className="p-0.5 text-outline hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <Header
        currentDate={currentDate}
        onNavigateWeek={handleNavigateWeek}
        onResetToToday={handleResetToToday}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenCreateTask={() => {
          setSelectedQuickDate(dateStr);
          setIsCreateTaskOpen(true);
        }}
        onOpenCreateHabit={() => setIsCreateHabitOpen(true)}
      />

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* System Alert Notification Banner */}
        {alertsQuery.data && alertsQuery.data.length > 0 && (
          <div className="mb-6 space-y-3">
            {alertsQuery.data.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center justify-between gap-4 p-4 rounded-xl bg-rose-950/30 border border-rose-800/40 text-rose-200 text-sm shadow-md animate-in fade-in duration-200"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-semibold text-rose-100">{alert.title}</p>
                    <p className="text-xs text-rose-300/80 truncate">{alert.message}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => retryHabitsMutation.mutate()}
                    disabled={retryHabitsMutation.isPending}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow transition disabled:opacity-50"
                  >
                    <RotateCw className={`w-3.5 h-3.5 ${retryHabitsMutation.isPending ? "animate-spin" : ""}`} />
                    {retryHabitsMutation.isPending ? "Retrying..." : "Retry Now"}
                  </button>
                  <button
                    onClick={() => dismissAlertMutation.mutate(alert.id)}
                    className="p-1.5 text-rose-400 hover:text-rose-200 rounded-lg hover:bg-rose-900/40 transition"
                    title="Dismiss alert"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "schedule" && (
          <WeekView
            scheduleData={scheduleQuery.data}
            taskTypes={taskTypesQuery.data || []}
            isLoading={scheduleQuery.isLoading}
            isError={scheduleQuery.isError}
            error={scheduleQuery.error}
            onUpdateStatus={(taskId, status) => updateStatusMutation.mutate({ taskId, status })}
            onOpenCancelModal={(task) => setTaskToCancel(task)}
            onDeleteTask={(taskId) => deleteTaskMutation.mutate(taskId)}
            onQuickAddTask={handleQuickAddTask}
            onOpenCreateType={() => setIsCreateTypeOpen(true)}
            onOpenCreateTask={() => {
              setSelectedQuickDate(dateStr);
              setIsCreateTaskOpen(true);
            }}
          />
        )}

        {activeTab === "habits" && (
          <HabitsView
            habits={habitsQuery.data || []}
            isLoading={habitsQuery.isLoading}
            isError={habitsQuery.isError}
            onOpenCreateHabit={() => setIsCreateHabitOpen(true)}
            onDeleteHabit={(habitId) => deleteHabitMutation.mutate(habitId)}
          />
        )}

        {activeTab === "analytics" && (
          <AnalyticsView
            analyticsData={analyticsQuery.data}
            isLoading={analyticsQuery.isLoading}
            onRefresh={() => analyticsQuery.refetch()}
            currentDate={currentDate}
            onNavigateWeek={handleNavigateWeek}
            onResetToToday={handleResetToToday}
          />
        )}
      </main>

      <CreateTypeModal
        isOpen={isCreateTypeOpen}
        onClose={() => setIsCreateTypeOpen(false)}
        existingTypes={taskTypesQuery.data || []}
        onSubmit={async (data) => {
          await upsertTypeMutation.mutateAsync(data);
        }}
        onDeleteType={async (typeId) => {
          await deleteTaskTypeMutation.mutateAsync(typeId);
        }}
      />

      <CreateTaskModal
        isOpen={isCreateTaskOpen}
        onClose={() => setIsCreateTaskOpen(false)}
        taskTypes={taskTypesQuery.data || []}
        defaultDate={selectedQuickDate}
        onSubmit={async (data) => {
          await createTaskMutation.mutateAsync(data);
        }}
      />

      <CancelTaskModal
        isOpen={!!taskToCancel}
        task={taskToCancel}
        onClose={() => setTaskToCancel(null)}
        onConfirmCancel={async (taskId, reason) => {
          await cancelTaskMutation.mutateAsync({ taskId, reason });
        }}
      />

      <CreateHabitModal
        isOpen={isCreateHabitOpen}
        onClose={() => setIsCreateHabitOpen(false)}
        onSubmit={async (data: HabitCreatePayload) => {
          await createHabitMutation.mutateAsync(data);
        }}
      />
    </div>
  );
}

function BackendWarmupGuard({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<"checking" | "waking" | "ready">("checking");
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    let timer: any;
    let pollInterval: any;
    let isMounted = true;

    // Track elapsed seconds
    timer = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);

    const pingBackend = async () => {
      try {
        const res = await api.checkHealth();
        if (res && res.status === "healthy") {
          if (isMounted) {
            setStatus("ready");
            clearInterval(timer);
            clearInterval(pollInterval);
          }
        }
      } catch {
        if (isMounted) {
          setStatus("waking");
        }
      }
    };

    // First ping immediately
    pingBackend();

    // Poll every 3.5 seconds while waking
    pollInterval = setInterval(pingBackend, 3500);

    return () => {
      isMounted = false;
      clearInterval(timer);
      clearInterval(pollInterval);
    };
  }, []);

  if (status === "ready") {
    return <>{children}</>;
  }

  return (
    <div className="fixed inset-0 bg-[#09090b] text-white flex flex-col items-center justify-center p-6 z-50">
      <div className="max-w-md w-full bg-[#18181b] border border-white/10 rounded-2xl p-8 shadow-2xl flex flex-col items-center text-center">
        <div className="relative mb-6">
          <div className="w-16 h-16 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin flex items-center justify-center" />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xs font-mono font-bold text-emerald-400">{elapsed}s</span>
          </div>
        </div>

        <h2 className="text-xl font-bold tracking-tight text-zinc-100 mb-2">
          {status === "checking" ? "Connecting to 3-2-1 OS..." : "Waking Cloud Backend..."}
        </h2>

        <p className="text-xs text-zinc-400 leading-relaxed mb-6">
          Free-tier cloud servers sleep when inactive. We are waking up your container and establishing a secure database connection.
        </p>

        {/* Progress bar simulation for typical 50-90s window */}
        <div className="w-full bg-zinc-800 rounded-full h-1.5 mb-3 overflow-hidden">
          <div
            className="bg-emerald-500 h-full transition-all duration-1000 ease-out rounded-full"
            style={{ width: `${Math.min(96, Math.max(10, (elapsed / 65) * 100))}%` }}
          />
        </div>

        <div className="flex justify-between w-full text-[10px] text-zinc-500 font-mono">
          <span>Cold Boot Window</span>
          <span>50–90s typical</span>
        </div>

        {elapsed > 80 && (
          <button
            onClick={() => window.location.reload()}
            className="mt-6 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 rounded-lg transition"
          >
            Retry Connection
          </button>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BackendWarmupGuard>
        <MainDashboard />
      </BackendWarmupGuard>
    </QueryClientProvider>
  );
}
