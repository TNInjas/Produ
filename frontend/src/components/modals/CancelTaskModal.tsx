import React, { useState, useEffect } from "react";
import { X, AlertCircle } from "lucide-react";
import type { CancellationReason, Task } from "../../types";

interface CancelTaskModalProps {
  isOpen: boolean;
  task: Task | null;
  onClose: () => void;
  onConfirmCancel: (taskId: number, reason: CancellationReason) => Promise<void>;
}

export const CancelTaskModal: React.FC<CancelTaskModalProps> = ({
  isOpen,
  task,
  onClose,
  onConfirmCancel,
}) => {
  const [reason, setReason] = useState<CancellationReason>("health");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setReason("health");
      setError(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen || !task) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await onConfirmCancel(task.id, reason);
      onClose();
    } catch (err: any) {
      if (err?.response?.status === 409) {
        setError(
          err?.response?.data?.detail ||
            "Sunday Buffer Overflow: Hard cap of 3 tasks reached for this week. Cannot reschedule more tasks to Sunday."
        );
      } else {
        setError(err?.response?.data?.detail || "Failed to process cancellation.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs p-4" onClick={onClose}>
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl w-full max-w-md shadow-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-outline-variant">
          <div>
            <h3 className="font-heading font-bold text-lg text-primary">Disrupt Task</h3>
            <p className="text-xs text-secondary mt-0.5">Asymmetric routing protocol</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-secondary hover:text-primary hover:bg-surface-container transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs space-y-0.5">
            <span className="text-secondary font-mono text-[10px] uppercase">Cancelling:</span>
            <p className="font-bold text-primary">{task.title}</p>
          </div>

          {error && (
            <div className="p-3 bg-surface-container border border-outline-variant rounded-lg flex items-start gap-2 text-xs text-primary">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-primary mb-2">
              Select Disruption Reason
            </label>

            <div className="space-y-2">
              <label
                className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition text-xs ${
                  reason === "health"
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-surface-container-low text-primary border-outline-variant hover:bg-surface-container"
                }`}
              >
                <input
                  type="radio"
                  name="reason"
                  value="health"
                  checked={reason === "health"}
                  onChange={() => setReason("health")}
                  className="mt-0.5"
                />
                <div>
                  <div className="font-semibold">Health / Physical Wellness</div>
                  <p className={`text-[11px] mt-0.5 ${reason === "health" ? "text-surface-container-highest" : "text-secondary"}`}>
                    Routes task to Sunday Buffer (Capped at 3 tasks max).
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition text-xs ${
                  reason === "urgent_work"
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-surface-container-low text-primary border-outline-variant hover:bg-surface-container"
                }`}
              >
                <input
                  type="radio"
                  name="reason"
                  value="urgent_work"
                  checked={reason === "urgent_work"}
                  onChange={() => setReason("urgent_work")}
                  className="mt-0.5"
                />
                <div>
                  <div className="font-semibold">Urgent Work / Emergency</div>
                  <p className={`text-[11px] mt-0.5 ${reason === "urgent_work" ? "text-surface-container-highest" : "text-secondary"}`}>
                    Routes task to Sunday Buffer (Capped at 3 tasks max).
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition text-xs ${
                  reason === "laziness"
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-surface-container-low text-primary border-outline-variant hover:bg-surface-container"
                }`}
              >
                <input
                  type="radio"
                  name="reason"
                  value="laziness"
                  checked={reason === "laziness"}
                  onChange={() => setReason("laziness")}
                  className="mt-0.5"
                />
                <div>
                  <div className="font-semibold">Laziness / Tiredness</div>
                  <p className={`text-[11px] mt-0.5 ${reason === "laziness" ? "text-surface-container-highest" : "text-secondary"}`}>
                    Increments Coaching Backlog counter. No reschedule granted.
                  </p>
                </div>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-semibold text-secondary hover:bg-surface-container transition"
            >
              Keep Task
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-full text-xs font-semibold bg-primary hover:opacity-90 text-on-primary transition disabled:opacity-50"
            >
              {isSubmitting ? "Routing..." : "Confirm Cancellation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
