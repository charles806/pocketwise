"use client";

import React, { useState, useMemo } from "react";
import { ChevronDown, ChevronUp, Edit2 } from "lucide-react";
import {
  TRANSFER_REASONS,
  TransferReason,
  getReasonsByCategory,
  getUserRecentReasons,
  NOTE_MAX_LENGTH,
} from "@repo/ui/transfer-reasons";

interface ReasonChipPickerProps {
  /** Pre-selected reason ID */
  value?: string;
  /** Called when reason selection changes */
  onChange: (reasonId: string) => void;
  /** Called when note changes */
  onNoteChange?: (note: string) => void;
  /** User's recent reason IDs (most recent first) */
  recentReasonIds?: string[];
  /** Whether the picker is disabled */
  disabled?: boolean;
  /** Custom className */
  className?: string;
  /** Placeholder for the note input */
  notePlaceholder?: string;
}

const INITIAL_VISIBLE_COUNT = 6;

export function ReasonChipPicker({
  value,
  onChange,
  onNoteChange,
  recentReasonIds = [],
  disabled = false,
  className = "",
  notePlaceholder = "Add a note (optional)",
}: ReasonChipPickerProps) {
  const [expanded, setExpanded] = useState(false);
  const [note, setNote] = useState("");
  const [showNote, setShowNote] = useState(false);

  // Get recent reasons for this user (up to 6)
  const recentReasons = useMemo(
    () => getUserRecentReasons(recentReasonIds, INITIAL_VISIBLE_COUNT),
    [recentReasonIds]
  );

  // All reasons grouped by category
  const reasonsByCategory = useMemo(() => getReasonsByCategory(), []);

  // Flatten all reasons for "See more" view
  const allReasons = useMemo(() => TRANSFER_REASONS, []);

  // Determine which reasons to show initially (recent reasons)
  const initialReasons = useMemo(() => {
    if (expanded) return allReasons;
    return recentReasons;
  }, [expanded, recentReasons, allReasons]);

  // Check if there are more reasons beyond the initial 6
  const hasMoreReasons = allReasons.length > INITIAL_VISIBLE_COUNT;

  const handleReasonSelect = (reasonId: string) => {
    if (disabled) return;
    onChange(reasonId);
  };

  const handleNoteChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newNote = e.target.value;
    if (newNote.length <= NOTE_MAX_LENGTH) {
      setNote(newNote);
      onNoteChange?.(newNote);
    }
  };

  const renderReasonChip = (reason: TransferReason, isRecent = false) => {
    const isSelected = value === reason.id;
    return (
      <button
        key={reason.id}
        type="button"
        disabled={disabled}
        onClick={() => handleReasonSelect(reason.id)}
        className={`
          flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all
          ${isSelected
            ? "bg-[#4f46e5] text-white shadow-md shadow-indigo-600/20"
            : "bg-slate-50 text-slate-700 border border-slate-200 hover:bg-white hover:border-[#4f46e5] hover:shadow-sm"}
          ${disabled ? "opacity-50 cursor-not-allowed" : "active:scale-[0.98]"}
        `}
      >
        {reason.label}
      </button>
    );
  };

  const renderCategorySection = (category: string, reasons: TransferReason[]) => {
    const isRecentCategory = category === "Recent";

    return (
      <div key={category} className="flex flex-col gap-3">
        {!isRecentCategory && (
          <span className="text-xs font-semibold uppercase text-slate-500 tracking-wide px-1">
            {category}
          </span>
        )}
        <div className="flex flex-wrap gap-2">
          {reasons.map((reason) =>
            renderReasonChip(reason, isRecentCategory)
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      {/* Reason Chips */}
      <div className="flex flex-col gap-4">
        {/* Recent/Initial Reasons */}
        {!expanded && recentReasons.length > 0 && (
          <div className="flex flex-col gap-3">
            <span className="text-xs font-semibold uppercase text-slate-500 tracking-wide px-1">
              Recent
            </span>
            <div className="flex flex-wrap gap-2">
              {recentReasons.map((reason) => renderReasonChip(reason, true))}
            </div>
          </div>
        )}

        {/* All Reasons (when expanded) */}
        {expanded && (
          <div className="flex flex-col gap-4">
            {Object.entries(reasonsByCategory).map(([category, reasons]) =>
              renderCategorySection(category, reasons)
            )}
          </div>
        )}

        {/* See More / See Less Toggle */}
        {hasMoreReasons && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setExpanded((prev) => !prev)}
            className="flex items-center justify-center gap-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 transition-all hover:border-[#4f46e5] hover:bg-white hover:shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-4 w-4" />
                See less
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                See more
              </>
            )}
          </button>
        )}
      </div>

      {/* Note Section */}
      <div className="flex flex-col gap-2">
        {!showNote ? (
          <button
            type="button"
            onClick={() => setShowNote(true)}
            disabled={disabled}
            className="flex items-center justify-center gap-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-500 transition-all hover:border-[#4f46e5] hover:bg-white hover:shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Edit2 className="h-4 w-4" />
            Add a note
          </button>
        ) : (
          <div className="flex flex-col gap-2">
            <textarea
              value={note}
              onChange={handleNoteChange}
              placeholder={notePlaceholder}
              maxLength={NOTE_MAX_LENGTH}
              disabled={disabled}
              rows={3}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm transition-all placeholder:text-slate-400 focus:border-[#4f46e5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4f46e5]/10 disabled:opacity-50 disabled:cursor-not-allowed resize-none"
            />
            <div className="flex justify-end text-xs text-slate-400">
              {note.length}/{NOTE_MAX_LENGTH}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ReasonChipPicker;