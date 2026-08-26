import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import type { TaskTypeModel } from "../../types";

interface CreateTypeModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingTypes: TaskTypeModel[];
  onSubmit: (data: {
    name: string;
    slot_assignment: "first_3_days" | "last_3_days";
  }) => Promise<void>;
  onDeleteType?: (typeId: number) => Promise<void>;
}

export const CreateTypeModal: React.FC<CreateTypeModalProps> = ({
  isOpen,
  onClose,
  existingTypes,
  onSubmit,
  onDeleteType,
}) => {
  const first3 = existingTypes.find((t) => t.slot_assignment === "first_3_days");
  const last3 = existingTypes.find((t) => t.slot_assignment === "last_3_days");

  const [slot, setSlot] = useState<"first_3_days" | "last_3_days">("first_3_days");
  const [name, setName] = useState("");

  // Sync name with existing types when modal opens or types load
  useEffect(() => {
    if (isOpen) {
      const current = slot === "first_3_days" ? first3 : last3;
      setName(current ? current.name : "");
      setError(null);
    }
  }, [isOpen, existingTypes]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSlotChange = (newSlot: "first_3_days" | "last_3_days") => {
    setSlot(newSlot);
    if (newSlot === "first_3_days" && first3) {
      setName(first3.name);
    } else if (newSlot === "last_3_days" && last3) {
      setName(last3.name);
    } else {
      setName("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Type Category Name is required");
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        slot_assignment: slot,
      });
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Failed to save type category");
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentType = slot === "first_3_days" ? first3 : last3;

  const handleDeleteType = async () => {
    if (!currentType || !onDeleteType) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await onDeleteType(currentType.id);
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Failed to delete type category");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs p-4" onClick={onClose}>
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl w-full max-w-md shadow-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-outline-variant">
          <div>
            <h3 className="font-heading font-bold text-lg text-primary">Configure Task Types</h3>
            <p className="text-xs text-secondary mt-0.5">Strict limit of 2 types (First 3 Days vs Last 3 Days)</p>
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

          {/* Current Config Summary */}
          <div className="grid grid-cols-2 gap-2 text-xs bg-surface-container-low p-3 rounded-lg border border-outline-variant">
            <div>
              <span className="text-[10px] uppercase font-bold text-secondary font-mono block">Slot 1 (Mon–Wed)</span>
              <span className="font-semibold text-primary truncate block">{first3?.name || "Not set"}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-secondary font-mono block">Slot 2 (Thu–Sat)</span>
              <span className="font-semibold text-primary truncate block">{last3?.name || "Not set"}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-primary mb-1.5">
              Assign to Days of the Week
            </label>
            <div className="space-y-2">
              <label
                className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition text-xs ${
                  slot === "first_3_days"
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-surface-container-low text-primary border-outline-variant hover:bg-surface-container"
                }`}
              >
                <input
                  type="radio"
                  name="slot"
                  value="first_3_days"
                  checked={slot === "first_3_days"}
                  onChange={() => handleSlotChange("first_3_days")}
                  className="mt-0.5"
                />
                <div>
                  <div className="font-semibold">First 3 days of the week</div>
                  <div className={`text-[11px] mt-0.5 ${slot === "first_3_days" ? "text-surface-container-highest" : "text-secondary"}`}>
                    Monday, Tuesday, Wednesday
                  </div>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition text-xs ${
                  slot === "last_3_days"
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-surface-container-low text-primary border-outline-variant hover:bg-surface-container"
                }`}
              >
                <input
                  type="radio"
                  name="slot"
                  value="last_3_days"
                  checked={slot === "last_3_days"}
                  onChange={() => handleSlotChange("last_3_days")}
                  className="mt-0.5"
                />
                <div>
                  <div className="font-semibold">Last 3 days of the week</div>
                  <div className={`text-[11px] mt-0.5 ${slot === "last_3_days" ? "text-surface-container-highest" : "text-secondary"}`}>
                    Thursday, Friday, Saturday
                  </div>
                </div>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-primary mb-1.5">Type Category Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Core Academics / Machine Learning"
              className="w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs text-primary focus:bg-white focus:outline-none focus:border-primary transition"
              required
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-outline-variant">
            {currentType && onDeleteType ? (
              <button
                type="button"
                onClick={handleDeleteType}
                disabled={isSubmitting}
                className="px-3.5 py-2 rounded-full text-xs font-semibold text-error hover:bg-surface-container transition disabled:opacity-50"
              >
                Delete Type
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2.5">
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
                {isSubmitting ? "Saving..." : "Save Type"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
