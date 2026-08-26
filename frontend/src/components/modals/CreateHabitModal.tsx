import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import type { HabitCreatePayload, HabitKind } from "../../types";

interface CreateHabitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: HabitCreatePayload) => Promise<void>;
}

export const CreateHabitModal: React.FC<CreateHabitModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<HabitKind>("permanent");
  const [activeFrom, setActiveFrom] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [activeUntil, setActiveUntil] = useState("");
  const [reminderTime, setReminderTime] = useState("08:00:00");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setName("");
      setKind("permanent");
      setActiveUntil("");
      setReminderTime("08:00:00");
      setError(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Habit name is required");
      return;
    }
    if (kind === "temporary" && !activeUntil) {
      setError("Temporary habits strictly require an Active Until expiration date.");
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        kind,
        active_from: activeFrom,
        active_until: kind === "temporary" ? activeUntil : null,
        reminder_time: reminderTime.length === 5 ? `${reminderTime}:00` : reminderTime,
      });
      setName("");
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Failed to register habit.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs p-4" onClick={onClose}>
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl w-full max-w-md shadow-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-outline-variant">
          <div>
            <h3 className="font-heading font-bold text-lg text-primary">Register Habit</h3>
            <p className="text-xs text-secondary mt-0.5">Automated reminder dispatch configuration</p>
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

          <div>
            <label className="block text-xs font-semibold text-primary mb-1.5">Habit Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Algorithmic Problem Solving (DPP)"
              className="w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-primary focus:bg-white focus:outline-none focus:border-primary"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-primary mb-1.5">Category</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setKind("permanent")}
                className={`p-2.5 rounded-lg border text-center text-xs transition ${
                  kind === "permanent"
                    ? "bg-primary text-on-primary border-primary font-semibold"
                    : "bg-surface-container-low text-primary border-outline-variant hover:bg-surface-container"
                }`}
              >
                Permanent
              </button>

              <button
                type="button"
                onClick={() => setKind("occasional")}
                className={`p-2.5 rounded-lg border text-center text-xs transition ${
                  kind === "occasional"
                    ? "bg-primary text-on-primary border-primary font-semibold"
                    : "bg-surface-container-low text-primary border-outline-variant hover:bg-surface-container"
                }`}
              >
                Occasional
              </button>

              <button
                type="button"
                onClick={() => setKind("temporary")}
                className={`p-2.5 rounded-lg border text-center text-xs transition ${
                  kind === "temporary"
                    ? "bg-primary text-on-primary border-primary font-semibold"
                    : "bg-surface-container-low text-primary border-outline-variant hover:bg-surface-container"
                }`}
              >
                Temporary
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-primary mb-1.5">Active From</label>
              <input
                type="date"
                value={activeFrom}
                onChange={(e) => setActiveFrom(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-primary focus:outline-none focus:border-primary font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-primary mb-1.5">
                Active Until {kind === "temporary" ? "(Required)" : ""}
              </label>
              <input
                type="date"
                value={activeUntil}
                onChange={(e) => setActiveUntil(e.target.value)}
                disabled={kind !== "temporary"}
                className={`w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-primary focus:outline-none focus:border-primary font-mono ${
                  kind !== "temporary" ? "opacity-40 cursor-not-allowed" : ""
                }`}
                required={kind === "temporary"}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-primary mb-1.5">
              Daily Notification Time (Local)
            </label>
            <input
              type="time"
              step="1"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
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
              {isSubmitting ? "Registering..." : "Save Habit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
