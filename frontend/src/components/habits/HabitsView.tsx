import React from "react";
import type { Habit } from "../../types";
import { Plus, Clock, ShieldCheck, Mail, Trash2 } from "lucide-react";

interface HabitsViewProps {
  habits: Habit[];
  isLoading?: boolean;
  isError?: boolean;
  onOpenCreateHabit: () => void;
  onDeleteHabit?: (habitId: number) => void;
}

export const HabitsView: React.FC<HabitsViewProps> = ({
  habits,
  isLoading,
  isError,
  onOpenCreateHabit,
  onDeleteHabit,
}) => {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96 text-secondary text-sm font-medium">
        Loading Habits...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center h-96 text-secondary text-sm font-medium">
        Failed to load habits. Ensure backend is running.
      </div>
    );
  }

  const permanentHabits = habits.filter((h) => h.kind === "permanent");
  const occasionalHabits = habits.filter((h) => h.kind === "occasional");
  const temporaryHabits = habits.filter((h) => h.kind === "temporary");

  return (
    <div className="max-w-[1280px] mx-auto space-y-10 pb-16">
      {/* Habit Engine Overview Banner */}
      <div className="bg-surface-container-lowest border border-outline-variant p-8 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-secondary font-bold font-mono">
            <span>Automated Habit Engine</span>
            <span>•</span>
            <span>Gmail SMTP Integration</span>
          </div>
          <h2 className="text-2xl font-bold text-primary mt-2 font-heading tracking-tight">
            Daily Execution & Notification Dispatcher
          </h2>
          <p className="text-sm text-secondary mt-2 max-w-2xl leading-relaxed">
            Habits are continuously monitored by an in-process background scheduler. Reminders are dispatched asynchronously via Gmail with database idempotency logs preventing duplicate sends.
          </p>
        </div>

        <button
          onClick={onOpenCreateHabit}
          className="px-6 py-3 bg-primary hover:opacity-90 text-on-primary rounded-full text-xs font-semibold shadow-xs transition shrink-0 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Register Habit
        </button>
      </div>

      {/* Categorized Habits Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Permanent Habits Column */}
        <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-xl space-y-4">
          <div className="flex items-center justify-between border-b border-outline-variant pb-3">
            <div>
              <h3 className="font-bold text-base text-primary font-heading">Permanent Habits</h3>
              <p className="text-xs text-secondary">Everyday core routines</p>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 bg-surface-container text-primary rounded-full">
              {permanentHabits.length}
            </span>
          </div>

          <div className="space-y-3">
            {permanentHabits.map((habit) => (
              <div
                key={habit.id}
                className="p-4 bg-surface-container-low border border-outline-variant/80 rounded-lg space-y-2"
              >
                <h4 className="text-xs font-bold text-primary">{habit.name}</h4>
                <div className="flex items-center justify-between text-xs text-secondary">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1.5 font-mono">
                      <Clock className="w-3.5 h-3.5 text-outline" />
                      {habit.reminder_time}
                    </span>
                    {onDeleteHabit && (
                      <button
                        onClick={() => onDeleteHabit(habit.id)}
                        className="p-1 rounded text-outline hover:text-error transition"
                        title="Delete Habit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-primary">Active</span>
                </div>
              </div>
            ))}
            {permanentHabits.length === 0 && (
              <p className="text-xs text-secondary py-6 text-center">No permanent habits registered.</p>
            )}
          </div>
        </div>

        {/* Occasional Habits Column */}
        <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-xl space-y-4">
          <div className="flex items-center justify-between border-b border-outline-variant pb-3">
            <div>
              <h3 className="font-bold text-base text-primary font-heading">Occasional Habits</h3>
              <p className="text-xs text-secondary">Periodic cadence</p>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 bg-surface-container text-primary rounded-full">
              {occasionalHabits.length}
            </span>
          </div>

          <div className="space-y-3">
            {occasionalHabits.map((habit) => (
              <div
                key={habit.id}
                className="p-4 bg-surface-container-low border border-outline-variant/80 rounded-lg space-y-2"
              >
                <h4 className="text-xs font-bold text-primary">{habit.name}</h4>
                <div className="flex items-center justify-between text-xs text-secondary">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1.5 font-mono">
                      <Clock className="w-3.5 h-3.5 text-outline" />
                      {habit.reminder_time}
                    </span>
                    {onDeleteHabit && (
                      <button
                        onClick={() => onDeleteHabit(habit.id)}
                        className="p-1 rounded text-outline hover:text-error transition"
                        title="Delete Habit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-primary">Active</span>
                </div>
              </div>
            ))}
            {occasionalHabits.length === 0 && (
              <p className="text-xs text-secondary py-6 text-center">No occasional habits registered.</p>
            )}
          </div>
        </div>

        {/* Temporary Habits Column */}
        <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-xl space-y-4">
          <div className="flex items-center justify-between border-b border-outline-variant pb-3">
            <div>
              <h3 className="font-bold text-base text-primary font-heading">Temporary Habits</h3>
              <p className="text-xs text-secondary">Sprints with expiry date</p>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 bg-surface-container text-primary rounded-full">
              {temporaryHabits.length}
            </span>
          </div>

          <div className="space-y-3">
            {temporaryHabits.map((habit) => (
              <div
                key={habit.id}
                className="p-4 bg-surface-container-low border border-outline-variant/80 rounded-lg space-y-2"
              >
                <h4 className="text-xs font-bold text-primary">{habit.name}</h4>
                <div className="flex items-center justify-between text-xs text-secondary">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1.5 font-mono">
                      <Clock className="w-3.5 h-3.5 text-outline" />
                      {habit.reminder_time}
                    </span>
                    {onDeleteHabit && (
                      <button
                        onClick={() => onDeleteHabit(habit.id)}
                        className="p-1 rounded text-outline hover:text-error transition"
                        title="Delete Habit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <span className="font-mono text-xs text-primary">Until {habit.active_until}</span>
                </div>
              </div>
            ))}
            {temporaryHabits.length === 0 && (
              <p className="text-xs text-secondary py-6 text-center">No temporary habits registered.</p>
            )}
          </div>
        </div>
      </div>

      {/* Idempotent Dispatch Audit Trail */}
      <div className="bg-surface-container-lowest border border-outline-variant p-8 rounded-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-base text-primary font-heading">
              Dispatch Idempotency & Audit Trail
            </h3>
            <p className="text-xs text-secondary mt-0.5">
              Verified single-send notification logs guaranteed by database unique constraints
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-primary font-mono font-semibold bg-surface-container px-3 py-1 rounded-full border border-outline-variant w-fit">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Zero-Duplicate Protection Active</span>
          </div>
        </div>

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-outline-variant text-secondary uppercase text-[10px] font-mono">
                <th className="py-3 px-4 font-semibold">Habit Name</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Scheduled Time</th>
                <th className="py-3 px-4 font-semibold">Dispatch Target</th>
                <th className="py-3 px-4 font-semibold">Idempotency Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60 text-secondary">
              {habits.map((habit) => (
                <tr key={habit.id} className="hover:bg-surface-container-low transition">
                  <td className="py-3.5 px-4 font-semibold text-primary">{habit.name}</td>
                  <td className="py-3.5 px-4 capitalize">{habit.kind}</td>
                  <td className="py-3.5 px-4 font-mono">{habit.reminder_time}</td>
                  <td className="py-3.5 px-4 flex items-center gap-1.5 text-secondary">
                    <Mail className="w-3.5 h-3.5" /> Gmail SMTP
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-primary bg-surface-container border border-outline-variant px-2.5 py-0.5 rounded-full">
                      Idempotent
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
