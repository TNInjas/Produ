import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import type { TaskComplexity, TaskType, TaskTypeModel } from "../../types";

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  taskTypes: TaskTypeModel[];
  onSubmit: (data: {
    title: string;
    type: TaskType;
    complexity: TaskComplexity;
    scheduled_date: string;
  }) => Promise<void>;
  defaultDate?: string;
}

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  isOpen,
  onClose,
  taskTypes,
  onSubmit,
  defaultDate,
}) => {
  const first3 = taskTypes.find((t) => t.slot_assignment === "first_3_days");
  const last3 = taskTypes.find((t) => t.slot_assignment === "last_3_days");

  const adjustDateForSlot = (dateStr: string, slot: "first_3_days" | "last_3_days") => {
    const d = new Date(dateStr + "T00:00:00");
    const dow = d.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
    if (slot === "first_3_days" && (dow < 1 || dow > 3)) {
      const diffToMon = dow === 0 ? 1 : (8 - dow) % 7;
      d.setDate(d.getDate() + diffToMon);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    if (slot === "last_3_days" && (dow < 4 || dow > 6)) {
      const diffToThu = dow === 0 ? 4 : 4 - dow;
      d.setDate(d.getDate() + diffToThu);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    return dateStr;
  };

  const initialSlot = !first3 && last3 ? "last_3_days" : "first_3_days";
  const [selectedSlot, setSelectedSlot] = useState<"first_3_days" | "last_3_days">(initialSlot);
  const [title, setTitle] = useState("");
  const [complexity, setComplexity] = useState<TaskComplexity>("simple");
  const todayStr = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;  
  const [scheduledDate, setScheduledDate] = useState(() => adjustDateForSlot(defaultDate || todayStr, initialSlot));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelectSlot = (slot: "first_3_days" | "last_3_days") => {
    setSelectedSlot(slot);
    setScheduledDate((prev) => adjustDateForSlot(prev, slot));
    setError(null);
  };

  // Sync scheduled date with slot selection if defaultDate changed
  useEffect(() => {
    if (defaultDate) {
      const d = new Date(defaultDate + "T00:00:00");
      const dayOfWeek = d.getDay();
      const slot = (dayOfWeek >= 4 && dayOfWeek <= 6) ? "last_3_days" : "first_3_days";
      setSelectedSlot(slot);
      setScheduledDate(adjustDateForSlot(defaultDate, slot));
    }
  }, [defaultDate]);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setTitle("");
      setComplexity("simple");
      setError(null);
      setIsSubmitting(false);
      const s = !first3 && last3 ? "last_3_days" : "first_3_days";
      setSelectedSlot(s);
      setScheduledDate(adjustDateForSlot(todayStr, s));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Task title is required");
      return;
    }
    setError(null);

    // Validate date matches selected slot
    const d = new Date(scheduledDate + "T00:00:00");
    const dow = d.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
    if (selectedSlot === "first_3_days" && (dow < 1 || dow > 3)) {
      setError("Selected date must be Monday, Tuesday, or Wednesday for this type category.");
      return;
    }
    if (selectedSlot === "last_3_days" && (dow < 4 || dow > 6)) {
      setError("Selected date must be Thursday, Friday, or Saturday for this type category.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        type: selectedSlot === "first_3_days" ? "type1" : "type2",
        complexity,
        scheduled_date: scheduledDate,
      });
      setTitle("");
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Failed to create task");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs p-4" onClick={onClose}>
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl w-full max-w-md shadow-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-outline-variant">
          <div>
            <h3 className="font-heading font-bold text-lg text-primary">Schedule New Task</h3>
            <p className="text-xs text-secondary mt-0.5">Select type category then assign day</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-secondary hover:text-primary hover:bg-surface-container transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-surface-container border border-outline-variant rounded-lg text-xs text-primary font-medium">
              {error}
            </div>
          )}

          {/* STEP 1: Select Type Category */}
          <div>
            <label className="block text-xs font-semibold text-primary mb-1.5">
              1. Select Type Category
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleSelectSlot("first_3_days")}
                className={`p-3 rounded-lg border text-left text-xs transition ${
                  selectedSlot === "first_3_days"
                    ? "bg-primary text-on-primary border-primary font-semibold"
                    : "bg-surface-container-low text-primary border-outline-variant hover:bg-surface-container"
                }`}
              >
                <div className="truncate font-bold">{first3?.name || "Type 1 (First 3 Days)"}</div>
                <div className={`text-[10px] mt-0.5 ${selectedSlot === "first_3_days" ? "text-surface-container-highest" : "text-secondary"}`}>
                  Mon, Tue, Wed
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectSlot("last_3_days")}
                className={`p-3 rounded-lg border text-left text-xs transition ${
                  selectedSlot === "last_3_days"
                    ? "bg-primary text-on-primary border-primary font-semibold"
                    : "bg-surface-container-low text-primary border-outline-variant hover:bg-surface-container"
                }`}
              >
                <div className="truncate font-bold">{last3?.name || "Type 2 (Last 3 Days)"}</div>
                <div className={`text-[10px] mt-0.5 ${selectedSlot === "last_3_days" ? "text-surface-container-highest" : "text-secondary"}`}>
                  Thu, Fri, Sat
                </div>
              </button>
            </div>
          </div>

          {/* STEP 2: Task Title */}
          <div>
            <label className="block text-xs font-semibold text-primary mb-1.5">2. Task Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Implement Raft Consensus Algorithm"
              className="w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-primary focus:bg-white focus:outline-none focus:border-primary transition"
              required
            />
          </div>

          {/* STEP 3: Complexity */}
          <div>
            <label className="block text-xs font-semibold text-primary mb-1.5">3. Task Complexity</label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setComplexity("simple")}
                className={`p-3 rounded-lg border text-left text-xs transition ${
                  complexity === "simple"
                    ? "bg-primary text-on-primary border-primary font-semibold"
                    : "bg-surface-container-low text-primary border-outline-variant hover:bg-surface-container"
                }`}
              >
                <div>Simple Task</div>
                <div className={`text-[10px] mt-0.5 ${complexity === "simple" ? "text-surface-container-highest" : "text-secondary"}`}>
                  Single day execution
                </div>
              </button>

              <button
                type="button"
                onClick={() => setComplexity("complex")}
                className={`p-3 rounded-lg border text-left text-xs transition ${
                  complexity === "complex"
                    ? "bg-primary text-on-primary border-primary font-semibold"
                    : "bg-surface-container-low text-primary border-outline-variant hover:bg-surface-container"
                }`}
              >
                <div>Complex Project</div>
                <div className={`text-[10px] mt-0.5 ${complexity === "complex" ? "text-surface-container-highest" : "text-secondary"}`}>
                  PPL (Plan→Perform→Learn)
                </div>
              </button>
            </div>
          </div>

          {/* STEP 4: Scheduled Date */}
          <div>
            <label className="block text-xs font-semibold text-primary mb-1.5">
              4. Scheduled Date (for {selectedSlot === "first_3_days" ? "Mon–Wed" : "Thu–Sat"})
            </label>
            <input
              type="date"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-primary focus:outline-none focus:border-primary font-mono"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-semibold text-secondary hover:bg-surface-container transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-full text-xs font-semibold bg-primary hover:opacity-90 text-on-primary transition disabled:opacity-50"
            >
              {isSubmitting ? "Creating..." : "Save Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
