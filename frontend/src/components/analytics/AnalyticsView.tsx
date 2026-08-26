import React, { useState } from "react";
import type { WeeklyAnalyticsResponse } from "../../types";
import {
  Lock,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  AlertTriangle,
  Target,
  Clock,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Calendar,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface AnalyticsViewProps {
  analyticsData?: WeeklyAnalyticsResponse;
  isLoading: boolean;
  onRefresh: () => void;
  currentDate?: Date;
  onNavigateWeek?: (offset: number) => void;
  onResetToToday?: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  analyticsData,
  isLoading,
  onRefresh,
  currentDate = new Date(),
  onNavigateWeek,
  onResetToToday,
}) => {
  // Chart series filters
  const [execFilter, setExecFilter] = useState<"all" | "this" | "prev">("all");
  const [disruptFilter, setDisruptFilter] = useState<"all" | "this" | "prev">("all");

  const startOfWeek = new Date(currentDate);
  const day = startOfWeek.getDay();
  const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
  startOfWeek.setDate(diff);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);

  const formatDate = (d: Date) =>
    d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96 text-secondary text-sm font-medium">
        Evaluating Server-Side Analytics Gate...
      </div>
    );
  }

  // --- LOCKED STATE ---
  if (!analyticsData || !analyticsData.unlocked) {
    return (
      <div className="max-w-2xl mx-auto my-12 bg-surface-container-lowest border border-outline-variant rounded-2xl p-8 text-center shadow-xs space-y-6">
        {/* Navigation to check other weeks */}
        {onNavigateWeek && (
          <div className="flex items-center justify-between border-b border-outline-variant pb-4">
            <button
              onClick={() => onNavigateWeek(-1)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-primary border border-outline-variant hover:bg-surface-container transition"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Previous Week
            </button>

            <span className="text-xs font-mono font-bold text-primary">
              {formatDate(startOfWeek)} — {formatDate(endOfWeek)}
            </span>

            <button
              onClick={() => onNavigateWeek(1)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-primary border border-outline-variant hover:bg-surface-container transition"
            >
              Next Week
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="w-12 h-12 rounded-xl bg-surface-container border border-outline-variant flex items-center justify-center mx-auto text-primary">
          <Lock className="w-6 h-6" />
        </div>

        <div>
          <h2 className="text-xl font-bold text-primary font-heading tracking-tight">
            Weekly Analysis Locked
          </h2>
          <p className="text-xs text-secondary max-w-md mx-auto mt-2 leading-relaxed">
            The 3-2-1 OS protocol enforces a strict analytics lock. Weekly analysis is computed dynamically and unlocks only when 100% of the week's tasks are resolved (<span className="font-semibold text-primary">done</span> or <span className="font-semibold text-primary">missed</span>).
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container border border-outline-variant text-primary text-xs font-semibold">
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          <span>{analyticsData?.pending_tasks_count ?? "Some"} Tasks Currently Pending in this Week</span>
        </div>

        <div className="pt-4 border-t border-outline-variant flex items-center justify-center gap-3">
          {onNavigateWeek && (
            <button
              onClick={() => onNavigateWeek(-1)}
              className="text-xs text-primary font-semibold hover:underline flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> View Previous Week's Analysis
            </button>
          )}
        </div>
      </div>
    );
  }

  const { data } = analyticsData;
  if (!data) return null;

  const renderDelta = (delta: number, isLowerBetter = false) => {
    if (delta === 0) {
      return (
        <span className="bg-surface-container border border-outline-variant text-secondary font-mono text-[11px] px-2 py-0.5 rounded-full flex items-center gap-1">
          <Minus className="w-3 h-3" /> 0 vs prev
        </span>
      );
    }
    const isGood = isLowerBetter ? delta < 0 : delta > 0;
    return (
      <span
        className={`border font-mono text-[11px] px-2 py-0.5 rounded-full flex items-center gap-1 ${
          isGood
            ? "bg-surface-container border-outline-variant text-primary font-semibold"
            : "bg-surface-container border-outline-variant text-secondary"
        }`}
      >
        {delta > 0 ? (
          <ArrowUpRight className="w-3 h-3" />
        ) : (
          <ArrowDownRight className="w-3 h-3" />
        )}
        {delta > 0 ? `+${delta}` : delta} vs prev
      </span>
    );
  };

  // Execution Chart Data
  const executionChartData = [
    {
      category: "Total Tasks",
      "This Week": data.execution.completed_tasks.current,
      "Previous Week": data.execution.completed_tasks.previous,
    },
    {
      category: "Type 1 (Academic)",
      "This Week": data.execution.type1_current.completed,
      "Previous Week": data.execution.type1_previous.completed,
    },
    {
      category: "Type 2 (Growth)",
      "This Week": data.execution.type2_current.completed,
      "Previous Week": data.execution.type2_previous.completed,
    },
  ];

  // Disruption Breakdown Chart Data
  const disruptionChartData = [
    {
      reason: "Health",
      "This Week": data.reschedule.reasons.health.current,
      "Previous Week": data.reschedule.reasons.health.previous,
    },
    {
      reason: "Laziness",
      "This Week": data.reschedule.reasons.laziness.current,
      "Previous Week": data.reschedule.reasons.laziness.previous,
    },
    {
      reason: "Urgent Work",
      "This Week": data.reschedule.reasons.urgent_work.current,
      "Previous Week": data.reschedule.reasons.urgent_work.previous,
    },
  ];

  return (
    <div className="max-w-[1280px] mx-auto space-y-10 pb-16">
      {/* Week Navigator Bar on Analysis Page */}
      {onNavigateWeek && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-surface-container-lowest border border-outline-variant p-4 rounded-2xl shadow-2xs">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-4 h-4 text-primary" />
            <span className="text-xs font-bold text-primary font-heading">
              Comparing Active Week with Previous Week
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigateWeek(-1)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-surface-container-low hover:bg-surface-container border border-outline-variant text-primary rounded-full text-xs font-semibold transition"
              title="Navigate to Previous Week"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous Week</span>
            </button>

            {onResetToToday && (
              <button
                onClick={onResetToToday}
                className="px-3 py-1.5 text-xs font-mono font-bold text-primary hover:bg-surface-container rounded-full transition"
              >
                Today
              </button>
            )}

            {onRefresh && (
              <button
                onClick={onRefresh}
                className="p-1.5 bg-surface-container-low hover:bg-surface-container border border-outline-variant text-primary rounded-full transition"
                title="Refresh Analytics"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={() => onNavigateWeek(1)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-surface-container-low hover:bg-surface-container border border-outline-variant text-primary rounded-full text-xs font-semibold transition"
              title="Navigate to Next Week"
            >
              <span>Next Week</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* SECTION 1: TASK & HABIT EXECUTION */}
      <section>
        <h3 className="font-heading font-bold text-lg text-primary mb-4 flex items-center gap-2">
          <Target className="w-5 h-5 text-primary" />
          Task & Habit Execution
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Card 1: Scheduled vs Completed */}
          <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-xl flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-4">
                <h4 className="text-xs uppercase tracking-widest text-secondary font-bold font-mono">
                  Task Completion
                </h4>
                {renderDelta(data.execution.completion_rate.delta)}
              </div>
              <div className="mb-4">
                <p className="text-xs text-secondary mb-1">This Week</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-primary font-mono tracking-tight">
                    {data.execution.completed_tasks.current}
                    <span className="text-lg text-outline">/{data.execution.total_scheduled.current}</span>
                  </span>
                  <span className="text-sm font-semibold text-secondary font-mono">
                    {data.execution.completion_rate.current}%
                  </span>
                </div>
                <div className="w-full progress-bar-thin bg-surface-variant mt-2">
                  <div
                    className="h-full bg-primary"
                    style={{ width: `${data.execution.completion_rate.current}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-outline-variant">
              <p className="text-xs text-secondary mb-1">Previous Week</p>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-bold text-primary font-mono">
                  {data.execution.completed_tasks.previous}
                  <span className="text-xs text-outline">/{data.execution.total_scheduled.previous}</span>
                </span>
                <span className="text-xs text-secondary font-mono">
                  {data.execution.completion_rate.previous}%
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Category Breakdown */}
          <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-xl flex flex-col justify-between">
            <div>
              <h4 className="text-xs uppercase tracking-widest text-secondary font-bold font-mono mb-4">
                Category Breakdown
              </h4>
              <div className="space-y-4">
                {/* Type 1 */}
                <div>
                  <div className="flex justify-between items-end mb-1 text-xs">
                    <span className="font-semibold text-primary">Slot 1 (Mon–Wed)</span>
                    <span className="font-mono text-primary">
                      {data.execution.type1_current.completed}/{data.execution.type1_current.scheduled}{" "}
                      <span className="text-outline">vs {data.execution.type1_previous.completed}/{data.execution.type1_previous.scheduled}</span>
                    </span>
                  </div>
                  <div className="w-full progress-bar-thin bg-surface-variant relative">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${data.execution.type1_current.rate}%` }}
                    />
                  </div>
                </div>

                {/* Type 2 */}
                <div>
                  <div className="flex justify-between items-end mb-1 text-xs">
                    <span className="font-semibold text-primary">Slot 2 (Thu–Sat)</span>
                    <span className="font-mono text-primary">
                      {data.execution.type2_current.completed}/{data.execution.type2_current.scheduled}{" "}
                      <span className="text-outline">vs {data.execution.type2_previous.completed}/{data.execution.type2_previous.scheduled}</span>
                    </span>
                  </div>
                  <div className="w-full progress-bar-thin bg-surface-variant relative">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${data.execution.type2_current.rate}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-outline-variant text-[11px] text-secondary">
              Slot 1: Mon–Wed focus | Slot 2: Thu–Sat execution
            </div>
          </div>

          {/* Card 3: Habit Consistency */}
          <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-xl flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-4">
                <h4 className="text-xs uppercase tracking-widest text-secondary font-bold font-mono">
                  Habit Consistency
                </h4>
                {renderDelta(data.execution.habit_permanent.delta)}
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-secondary">Permanent</span>
                  <span className="font-mono font-bold text-primary">
                    {data.execution.habit_permanent.current}%{" "}
                    <span className="text-outline font-normal">({data.execution.habit_permanent.previous}%)</span>
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-secondary">Occasional</span>
                  <span className="font-mono font-bold text-primary">
                    {data.execution.habit_occasional.current}%{" "}
                    <span className="text-outline font-normal">({data.execution.habit_occasional.previous}%)</span>
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-secondary">Temporary</span>
                  <span className="font-mono font-bold text-primary">
                    {data.execution.habit_temporary.current}%{" "}
                    <span className="text-outline font-normal">({data.execution.habit_temporary.previous}%)</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-outline-variant text-[11px] text-secondary">
              Automated evaluation via Gmail logs
            </div>
          </div>
        </div>

        {/* Side-by-Side Visual Graph with Interactive Toggles */}
        <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <h4 className="text-xs font-bold text-primary uppercase tracking-wider font-mono">
              Task Execution Comparison Chart
            </h4>

            {/* Interactive Graph Series Buttons */}
            <div className="flex items-center gap-1 bg-surface-container p-1 rounded-full text-xs self-start sm:self-auto">
              <button
                onClick={() => setExecFilter("all")}
                className={`px-3 py-1 rounded-full font-medium transition ${
                  execFilter === "all" ? "bg-primary text-on-primary font-semibold" : "text-secondary hover:text-primary"
                }`}
              >
                Both Weeks
              </button>
              <button
                onClick={() => setExecFilter("this")}
                className={`px-3 py-1 rounded-full font-medium transition ${
                  execFilter === "this" ? "bg-primary text-on-primary font-semibold" : "text-secondary hover:text-primary"
                }`}
              >
                This Week Only
              </button>
              <button
                onClick={() => setExecFilter("prev")}
                className={`px-3 py-1 rounded-full font-medium transition ${
                  execFilter === "prev" ? "bg-primary text-on-primary font-semibold" : "text-secondary hover:text-primary"
                }`}
              >
                Previous Week Only
              </button>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={executionChartData} barGap={8}>
                <XAxis dataKey="category" stroke="#71717a" fontSize={12} />
                <YAxis stroke="#71717a" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderColor: "#e4e4e7",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Legend
                  onClick={(e: any) => {
                    if (e.dataKey === "This Week") {
                      setExecFilter(execFilter === "this" ? "all" : "this");
                    } else if (e.dataKey === "Previous Week") {
                      setExecFilter(execFilter === "prev" ? "all" : "prev");
                    }
                  }}
                />
                {(execFilter === "all" || execFilter === "this") && (
                  <Bar dataKey="This Week" fill="#18181b" radius={[4, 4, 0, 0]} />
                )}
                {(execFilter === "all" || execFilter === "prev") && (
                  <Bar dataKey="Previous Week" fill="#a1a1aa" radius={[4, 4, 0, 0]} />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* SECTION 2: BACKLOG TRACKING */}
      <section>
        <h3 className="font-heading font-bold text-lg text-primary mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5 text-primary" />
          Backlog Tracking & Academic Misses
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface-container-lowest border border-outline-variant p-5 rounded-xl space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-secondary font-medium">Coaching Backlogs</span>
              {renderDelta(data.backlog.coaching_backlogs_created.delta, true)}
            </div>
            <div className="text-2xl font-extrabold text-primary font-mono">
              {data.backlog.coaching_backlogs_created.current}{" "}
              <span className="text-xs text-outline font-normal">vs {data.backlog.coaching_backlogs_created.previous}</span>
            </div>
            <p className="text-[11px] text-secondary">Missed lectures tagged Laziness</p>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant p-5 rounded-xl space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-secondary font-medium">Notes Misses</span>
              {renderDelta(data.backlog.notes_misses.delta, true)}
            </div>
            <div className="text-2xl font-extrabold text-primary font-mono">
              {data.backlog.notes_misses.current}{" "}
              <span className="text-xs text-outline font-normal">vs {data.backlog.notes_misses.previous}</span>
            </div>
            <p className="text-[11px] text-secondary">Nightly review blocks</p>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant p-5 rounded-xl space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-secondary font-medium">Active Recall Misses</span>
              {renderDelta(data.backlog.recall_misses.delta, true)}
            </div>
            <div className="text-2xl font-extrabold text-primary font-mono">
              {data.backlog.recall_misses.current}{" "}
              <span className="text-xs text-outline font-normal">vs {data.backlog.recall_misses.previous}</span>
            </div>
            <p className="text-[11px] text-secondary">Nightly recall sessions</p>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant p-5 rounded-xl space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-secondary font-medium">All-Time Debt</span>
              <span className="font-mono text-[10px] uppercase bg-surface-container px-1.5 py-0.5 rounded font-bold">
                Cumulative
              </span>
            </div>
            <div className="text-2xl font-extrabold text-primary font-mono">
              {data.backlog.cumulative_backlog_total}
            </div>
            <p className="text-[11px] text-secondary">Total lectures in debt queue</p>
          </div>
        </div>
      </section>

      {/* SECTION 3: RESCHEDULED & CANCELLED TASKS */}
      <section>
        <h3 className="font-heading font-bold text-lg text-primary mb-4 flex items-center gap-2">
          <RefreshCw className="w-5 h-5 text-primary" />
          Rescheduled & Disruption Audit
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-xl space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="text-secondary font-medium">Sunday Buffer Counter</span>
              {renderDelta(data.reschedule.sunday_reschedule_count.delta, true)}
            </div>
            <div className="text-3xl font-extrabold text-primary font-mono">
              {data.reschedule.sunday_reschedule_count.current} / 3
            </div>
            <div className="w-full progress-bar-thin bg-surface-variant">
              <div
                className="h-full bg-primary"
                style={{ width: `${(data.reschedule.sunday_reschedule_count.current / 3) * 100}%` }}
              />
            </div>
            <p className="text-xs text-secondary">
              Prev week: {data.reschedule.sunday_reschedule_count.previous} / 3
            </p>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-xl space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="text-secondary font-medium">Overflow to Backlog</span>
              {renderDelta(data.reschedule.overflow_carry_forward.delta, true)}
            </div>
            <div className="text-3xl font-extrabold text-primary font-mono">
              {data.reschedule.overflow_carry_forward.current}
            </div>
            <p className="text-xs text-secondary">
              Prev week: {data.reschedule.overflow_carry_forward.previous} overflow tasks
            </p>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-xl space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="text-secondary font-medium">Total Disruptions</span>
              {renderDelta(data.reschedule.reasons.total_disruptions.delta, true)}
            </div>
            <div className="text-3xl font-extrabold text-primary font-mono">
              {data.reschedule.reasons.total_disruptions.current}
            </div>
            <div className="flex items-center gap-2 text-xs text-secondary font-mono">
              <span>H: {data.reschedule.reasons.health.current}</span>
              <span>•</span>
              <span>L: {data.reschedule.reasons.laziness.current}</span>
              <span>•</span>
              <span>U: {data.reschedule.reasons.urgent_work.current}</span>
            </div>
          </div>
        </div>

        {/* Disruption Breakdown Graph with Interactive Toggles */}
        <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <h4 className="text-xs font-bold text-primary uppercase tracking-wider font-mono">
              Disruption Root Cause Breakdown
            </h4>

            <div className="flex items-center gap-1 bg-surface-container p-1 rounded-full text-xs self-start sm:self-auto">
              <button
                onClick={() => setDisruptFilter("all")}
                className={`px-3 py-1 rounded-full font-medium transition ${
                  disruptFilter === "all" ? "bg-primary text-on-primary font-semibold" : "text-secondary hover:text-primary"
                }`}
              >
                Both Weeks
              </button>
              <button
                onClick={() => setDisruptFilter("this")}
                className={`px-3 py-1 rounded-full font-medium transition ${
                  disruptFilter === "this" ? "bg-primary text-on-primary font-semibold" : "text-secondary hover:text-primary"
                }`}
              >
                This Week Only
              </button>
              <button
                onClick={() => setDisruptFilter("prev")}
                className={`px-3 py-1 rounded-full font-medium transition ${
                  disruptFilter === "prev" ? "bg-primary text-on-primary font-semibold" : "text-secondary hover:text-primary"
                }`}
              >
                Previous Week Only
              </button>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={disruptionChartData} barGap={8}>
                <XAxis dataKey="reason" stroke="#71717a" fontSize={12} />
                <YAxis stroke="#71717a" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderColor: "#e4e4e7",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Legend
                  onClick={(e: any) => {
                    if (e.dataKey === "This Week") {
                      setDisruptFilter(disruptFilter === "this" ? "all" : "this");
                    } else if (e.dataKey === "Previous Week") {
                      setDisruptFilter(disruptFilter === "prev" ? "all" : "prev");
                    }
                  }}
                />
                {(disruptFilter === "all" || disruptFilter === "this") && (
                  <Bar dataKey="This Week" fill="#18181b" radius={[4, 4, 0, 0]} />
                )}
                {(disruptFilter === "all" || disruptFilter === "prev") && (
                  <Bar dataKey="Previous Week" fill="#a1a1aa" radius={[4, 4, 0, 0]} />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
};
