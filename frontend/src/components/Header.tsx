import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  BarChart2,
  CheckSquare,
  Calendar as CalendarIcon,
} from "lucide-react";

interface HeaderProps {
  currentDate: Date;
  onNavigateWeek: (offset: number) => void;
  onResetToToday: () => void;
  activeTab: "schedule" | "habits" | "analytics";
  setActiveTab: (tab: "schedule" | "habits" | "analytics") => void;
  onOpenCreateTask: () => void;
  onOpenCreateHabit: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentDate,
  onNavigateWeek,
  onResetToToday,
  activeTab,
  setActiveTab,
  onOpenCreateTask,
  onOpenCreateHabit,
}) => {
  const startOfWeek = new Date(currentDate);
  const day = startOfWeek.getDay();
  const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
  startOfWeek.setDate(diff);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);

  const prevStart = new Date(startOfWeek);
  prevStart.setDate(prevStart.getDate() - 7);
  const prevEnd = new Date(endOfWeek);
  prevEnd.setDate(prevEnd.getDate() - 7);

  const formatDate = (d: Date) =>
    d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

  const getPageInfo = () => {
    switch (activeTab) {
      case "schedule":
        return {
          title: "Weekly Schedule",
          subtitle: `Your 3-2-1 Execution Protocol — ${formatDate(startOfWeek)} to ${formatDate(endOfWeek)}`,
        };
      case "analytics":
        return {
          title: "Weekly Analysis",
          subtitle: `Week-over-Week Comparative Execution, Backlog & Disruption Review — ${formatDate(startOfWeek)}–${formatDate(endOfWeek)} vs ${formatDate(prevStart)}–${formatDate(prevEnd)}`,
        };
      case "habits":
        return {
          title: "Habits Log",
          subtitle: `Your 3-2-1 Execution Protocol — Habit Engine & Dispatch Log`,
        };
    }
  };

  const pageInfo = getPageInfo();

  return (
    <header className="w-full bg-background border-b border-outline-variant">
      {/* Top Navbar */}
      <nav className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex justify-between items-center border-b border-outline-variant/60">
        <div className="flex items-center gap-3">
          <span className="font-heading font-extrabold text-xl tracking-tight text-primary">
            3-2-1 OS
          </span>
          <span className="hidden sm:inline-block text-[11px] font-mono text-secondary px-2.5 py-0.5 bg-surface-container rounded-full">
            Execution Protocol
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onOpenCreateHabit}
            className="px-4 py-1.5 text-xs font-semibold text-primary border border-outline-variant rounded-full hover:bg-surface-container transition-colors"
          >
            + Register Habit
          </button>
          <button
            onClick={onOpenCreateTask}
            className="px-4 py-1.5 text-xs font-semibold text-on-primary bg-primary rounded-full hover:opacity-90 transition-opacity"
          >
            + New Task
          </button>
        </div>
      </nav>

      {/* Page Header Section */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-primary font-heading tracking-tight">
              {pageInfo.title}
            </h1>
            <p className="text-xs text-secondary mt-1 font-body">
              {pageInfo.subtitle}
            </p>
          </div>

          {/* Date Navigator */}
          {activeTab !== "habits" && (
            <div className="flex items-center gap-1 bg-surface-container-lowest border border-outline-variant rounded-full p-0.5 self-start md:self-auto shadow-2xs">
              <button
                onClick={() => onNavigateWeek(-1)}
                className="p-1.5 text-secondary hover:text-primary hover:bg-surface-container rounded-full transition"
                title="Previous Week"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onResetToToday}
                className="px-3 py-0.5 text-xs font-semibold text-primary hover:bg-surface-container rounded-full transition font-mono"
              >
                {formatDate(startOfWeek)} — {formatDate(endOfWeek)}
              </button>
              <button
                onClick={() => onNavigateWeek(1)}
                className="p-1.5 text-secondary hover:text-primary hover:bg-surface-container rounded-full transition"
                title="Next Week"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 border-b border-outline-variant pb-2.5 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab("schedule")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "schedule"
                ? "bg-primary text-on-primary"
                : "text-secondary hover:text-primary hover:bg-surface-container"
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            Weekly Schedule
          </button>
          <button
            onClick={() => setActiveTab("analytics")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "analytics"
                ? "bg-primary text-on-primary"
                : "text-secondary hover:text-primary hover:bg-surface-container"
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            Analysis
          </button>
          <button
            onClick={() => setActiveTab("habits")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "habits"
                ? "bg-primary text-on-primary"
                : "text-secondary hover:text-primary hover:bg-surface-container"
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            Habits Log
          </button>
        </div>
      </div>
    </header>
  );
};
