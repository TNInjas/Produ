import React from "react";
import type { ScheduleWeekResponse, Task, TaskTypeModel } from "../../types";
import { Loader2, AlertCircle, PlusSquare, Layers, Check, X, RotateCcw, Trash2 } from "lucide-react";

interface WeekViewProps {
  scheduleData?: ScheduleWeekResponse;
  taskTypes: TaskTypeModel[];
  isLoading: boolean;
  isError: boolean;
  error?: any;
  onUpdateStatus: (taskId: number, status: "pending" | "done" | "missed") => void;
  onOpenCancelModal: (task: Task) => void;
  onDeleteTask?: (taskId: number) => void;
  onQuickAddTask: (dateStr: string) => void;
  onOpenCreateType: () => void;
  onOpenCreateTask: () => void;
}

export const WeekView: React.FC<WeekViewProps> = ({
  scheduleData,
  taskTypes,
  isLoading,
  isError,
  error,
  onUpdateStatus,
  onOpenCancelModal,
  onDeleteTask,
  onOpenCreateType,
  onOpenCreateTask,
}) => {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-3 text-secondary">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
        <p className="text-xs font-semibold">Loading Weekly Schedule...</p>
      </div>
    );
  }

  if (isError || !scheduleData) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-3 text-secondary">
        <AlertCircle className="w-6 h-6 text-primary" />
        <p className="text-xs font-semibold">Unable to connect to local backend.</p>
        <p className="text-[11px] text-secondary">{error?.message || "Ensure FastAPI is running."}</p>
      </div>
    );
  }

  const first3Type = taskTypes.find((t) => t.slot_assignment === "first_3_days");
  const last3Type = taskTypes.find((t) => t.slot_assignment === "last_3_days");

  const filterParentTasks = (tasks: Task[]) => tasks.filter((t) => !(t.complexity === "complex" && !t.parent_task_id && !t.stage));

  // Collect all tasks for First 3 Days (Mon, Tue, Wed)
  const first3Days = scheduleData.days.slice(0, 3);
  const first3Tasks = filterParentTasks(first3Days.flatMap((d) => d.tasks));

  // Collect all tasks for Last 3 Days (Thu, Fri, Sat)
  const last3Days = scheduleData.days.slice(3, 6);
  const last3Tasks = filterParentTasks(last3Days.flatMap((d) => d.tasks));

  // Sunday buffer tasks
  const sunday = scheduleData.days[6];
  const sundayTasks = sunday ? sunday.tasks : [];

  const renderTaskItem = (task: Task) => {
    const isDone = task.status === "done";
    const isMissed = task.status === "missed";
    const dayName = new Date(task.scheduled_date + "T00:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

    return (
      <div
        key={task.id}
        className={`p-3.5 bg-surface-container-low border border-outline-variant rounded-xl flex items-center justify-between gap-3 transition-all ${
          isDone ? "opacity-60 bg-surface-container" : isMissed ? "opacity-50 line-through" : ""
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-[10px] font-mono font-bold bg-surface-container-highest px-2 py-0.5 rounded text-secondary shrink-0">
            {dayName}
          </span>
          {task.stage && (
            <span className="text-[10px] font-mono font-bold bg-primary text-on-primary px-2 py-0.5 rounded uppercase shrink-0">
              PPL: {task.stage}
            </span>
          )}
          <span className={`text-xs font-semibold text-primary truncate ${isDone ? "line-through text-secondary" : ""}`}>
            {task.title}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onUpdateStatus(task.id, isDone ? "pending" : "done")}
            className={`p-1.5 rounded-lg transition ${
              isDone ? "bg-primary text-on-primary" : "text-outline hover:text-primary hover:bg-surface-container"
            }`}
            title={isDone ? "Undo Done" : "Mark Done"}
          >
            <Check className="w-3.5 h-3.5" />
          </button>
          {!isDone && !isMissed && (
            <button
              onClick={() => onOpenCancelModal(task)}
              className="p-1.5 rounded-lg text-outline hover:text-error hover:bg-surface-container transition"
              title="Disrupt / Cancel Task"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          {isMissed && (
            <button
              onClick={() => onUpdateStatus(task.id, "pending")}
              className="p-1.5 rounded-lg text-outline hover:text-primary hover:bg-surface-container transition"
              title="Revert Status"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
          {onDeleteTask && (
            <button
              onClick={() => onDeleteTask(task.id)}
              className="p-1.5 rounded-lg text-outline hover:text-error hover:bg-surface-container transition"
              title="Delete Task Permanently"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full space-y-8 pb-16">
      {/* 2 DOTTED SQUARE ACTION BOXES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Dotted Square 1: Add type */}
        <button
          onClick={onOpenCreateType}
          className="border-2 border-dashed border-outline/70 hover:border-primary bg-surface-container-lowest/80 hover:bg-surface-container-lowest p-5 rounded-2xl flex items-center gap-4 text-left transition-all group shadow-2xs cursor-pointer"
        >
          <div className="w-12 h-12 rounded-xl border-2 border-dashed border-outline/80 group-hover:border-primary flex items-center justify-center text-primary font-bold shrink-0">
            <Layers className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="font-heading font-extrabold text-base text-primary flex items-center gap-2">
              <span>Add type</span>
              <span className="text-[10px] font-mono font-normal text-secondary bg-surface-container px-2 py-0.5 rounded-full">
                Strict Limit: 2 Types
              </span>
            </div>
            <p className="text-xs text-secondary mt-1 truncate">
              {first3Type?.name ? `Slot 1 (Mon–Wed): ${first3Type.name}` : "Configure Mon–Wed"} • {last3Type?.name ? `Slot 2 (Thu–Sat): ${last3Type.name}` : "Configure Thu–Sat"}
            </p>
          </div>
        </button>

        {/* Dotted Square 2: Add task */}
        <button
          onClick={onOpenCreateTask}
          className="border-2 border-dashed border-outline/70 hover:border-primary bg-surface-container-lowest/80 hover:bg-surface-container-lowest p-5 rounded-2xl flex items-center gap-4 text-left transition-all group shadow-2xs cursor-pointer"
        >
          <div className="w-12 h-12 rounded-xl border-2 border-dashed border-outline/80 group-hover:border-primary flex items-center justify-center text-primary font-bold shrink-0">
            <PlusSquare className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="font-heading font-extrabold text-base text-primary">
              Add task
            </div>
            <p className="text-xs text-secondary mt-1 truncate">
              Select type category first, then assign day & complexity
            </p>
          </div>
        </button>
      </div>

      {/* 2 TYPE CATEGORIES CONTAINER */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* TYPE 1 (First 3 Days: Monday, Tuesday, Wednesday) */}
        {(first3Type || first3Tasks.length > 0) && (
          <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-2xl shadow-2xs space-y-4">
            <div className="flex items-start justify-between border-b border-outline-variant pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-mono font-bold bg-primary text-on-primary px-2.5 py-0.5 rounded-full">
                    First 3 Days
                  </span>
                  <span className="text-xs text-secondary font-mono">Monday • Tuesday • Wednesday</span>
                </div>
                <h3 className="font-heading font-extrabold text-lg text-primary mt-1.5">
                  {first3Type?.name || "Slot 1 (Mon–Wed)"}
                </h3>
              </div>
            </div>

            {/* Task List */}
            <div className="space-y-2.5 min-h-[140px]">
              {first3Tasks.length === 0 ? (
                <div className="border border-dashed border-outline-variant p-8 rounded-xl text-center text-xs text-secondary flex flex-col items-center justify-center h-full">
                  <span>No tasks scheduled for {first3Type?.name || "Slot 1"}</span>
                  <span className="text-[10px] text-outline mt-1">Click the dotted 'Add task' box above to schedule</span>
                </div>
              ) : (
                first3Tasks.map((t) => renderTaskItem(t))
              )}
            </div>
          </div>
        )}

        {/* TYPE 2 (Last 3 Days: Thursday, Friday, Saturday) */}
        {(last3Type || last3Tasks.length > 0) && (
          <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-2xl shadow-2xs space-y-4">
            <div className="flex items-start justify-between border-b border-outline-variant pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-mono font-bold bg-surface-container-highest text-primary border border-outline-variant px-2.5 py-0.5 rounded-full">
                    Last 3 Days
                  </span>
                  <span className="text-xs text-secondary font-mono">Thursday • Friday • Saturday</span>
                </div>
                <h3 className="font-heading font-extrabold text-lg text-primary mt-1.5">
                  {last3Type?.name || "Slot 2 (Thu–Sat)"}
                </h3>
              </div>
            </div>

            {/* Task List */}
            <div className="space-y-2.5 min-h-[140px]">
              {last3Tasks.length === 0 ? (
                <div className="border border-dashed border-outline-variant p-8 rounded-xl text-center text-xs text-secondary flex flex-col items-center justify-center h-full">
                  <span>No tasks scheduled for {last3Type?.name || "Slot 2"}</span>
                  <span className="text-[10px] text-outline mt-1">Click the dotted 'Add task' box above to schedule</span>
                </div>
              ) : (
                last3Tasks.map((t) => renderTaskItem(t))
              )}
            </div>
          </div>
        )}
      </div>

      {/* SUNDAY BUFFER CONTAINER */}
      <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-2xl shadow-2xs space-y-3">
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-mono font-bold bg-zinc-800 text-white px-2 py-0.5 rounded-full">
                Sunday
              </span>
              <span className="text-xs font-bold text-primary font-heading">Overflow Buffer Queue</span>
            </div>
            <p className="text-xs text-secondary mt-0.5">
              Protected recovery buffer (Max 3 tasks quota)
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-3 py-1 bg-surface-container text-primary rounded-full border border-outline-variant">
            {sundayTasks.length} / 3 Tasks Capacity
          </span>
        </div>

        <div className="space-y-2">
          {sundayTasks.length === 0 ? (
            <div className="border border-dashed border-outline-variant p-6 rounded-xl text-center text-xs text-secondary">
              No disrupted tasks routed to Sunday buffer.
            </div>
          ) : (
            sundayTasks.map((t) => renderTaskItem(t))
          )}
        </div>
      </div>
    </div>
  );
};
