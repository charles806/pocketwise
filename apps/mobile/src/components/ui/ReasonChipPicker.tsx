import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  TextInput,
} from "react-native";
import { ChevronDown, ChevronUp, Edit2, Check } from "lucide-react-native";
import { BottomSheet } from "./BottomSheet";
import { typography, colors, spacing, radius } from "@/constants/theme";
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
  /** Custom style */
  style?: any;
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
  style,
  notePlaceholder = "Add a note (optional)",
}: ReasonChipPickerProps) {
  const [expanded, setExpanded] = useState(false);
  const [note, setNote] = useState("");
  const [showNote, setShowNote] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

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
    setSheetOpen(false);
  };

  const handleNoteChange = (newNote: string) => {
    if (newNote.length <= NOTE_MAX_LENGTH) {
      setNote(newNote);
      onNoteChange?.(newNote);
    }
  };

  const renderReasonChip = (reason: TransferReason, isRecent = false) => {
    const isSelected = value === reason.id;
    return (
      <Pressable
        key={reason.id}
        onPress={() => handleReasonSelect(reason.id)}
        disabled={disabled}
        style={[
          styles.chip,
          isSelected && styles.chipSelected,
          disabled && styles.chipDisabled,
        ]}
      >
        <Text
          style={[
            styles.chipText,
            isSelected && styles.chipTextSelected,
            disabled && styles.chipTextDisabled,
          ]}
        >
          {reason.label}
        </Text>
        {isSelected && <Check size={14} color="#fff" />}
      </Pressable>
    );
  };

  const renderCategorySection = (category: string, reasons: TransferReason[]) => {
    const isRecentCategory = category === "Recent";

    return (
      <View key={category} style={styles.categorySection}>
        {!isRecentCategory && (
          <Text style={styles.categoryTitle}>{category}</Text>
        )}
        <View style={styles.chipRow}>
          {reasons.map((reason) => renderReasonChip(reason, isRecentCategory))}
        </View>
      </View>
    );
  };

  const renderReasonsList = () => {
    if (!expanded) {
      // Show only recent reasons
      if (recentReasons.length === 0) return null;
      return (
        <View style={styles.categorySection}>
          <Text style={styles.categoryTitle}>Recent</Text>
          <View style={styles.chipRow}>
            {recentReasons.map((reason) => renderReasonChip(reason, true))}
          </View>
        </View>
      );
    }

    // Show all reasons grouped by category
    return (
      <View style={styles.allReasonsContainer}>
        {Object.entries(reasonsByCategory).map(([category, reasons]) =>
          renderCategorySection(category, reasons)
        )}
      </View>
    );
  };

  return (
    <View style={[styles.container, style]}>
      {/* Reason Chips - Main View (shows recent or all based on expanded) */}
      <View style={styles.chipsContainer}>{renderReasonsList()}</View>

      {/* See More / See Less Toggle */}
      {hasMoreReasons && (
        <Pressable
          onPress={() => setExpanded((prev) => !prev)}
          disabled={disabled}
          style={[
            styles.toggleButton,
            disabled && styles.toggleButtonDisabled,
          ]}
        >
          <Text
            style={[
              styles.toggleButtonText,
              disabled && styles.toggleButtonTextDisabled,
            ]}
          >
            {expanded ? "See less " : "See more "}
            {expanded ? <ChevronUp size={16} color="#4f46e5" /> : <ChevronDown size={16} color="#4f46e5" />}
          </Text>
        </Pressable>
      )}

      {/* Note Section */}
      <View style={styles.noteContainer}>
        {!showNote ? (
          <Pressable
            onPress={() => setShowNote(true)}
            disabled={disabled}
            style={[
              styles.noteTrigger,
              disabled && styles.noteTriggerDisabled,
            ]}
          >
            <Text
              style={[
                styles.noteTriggerText,
                disabled && styles.noteTriggerTextDisabled,
              ]}
            >
              <Edit2 size={16} color="#94a3b8" />
              <Text style={{ marginLeft: 6 }}>Add a note</Text>
            </Text>
          </Pressable>
        ) : (
          <View style={styles.noteInputContainer}>
            <TextInput
              value={note}
              onChangeText={handleNoteChange}
              placeholder={notePlaceholder}
              maxLength={NOTE_MAX_LENGTH}
              disabled={disabled}
              multiline
              numberOfLines={3}
              style={[
                styles.noteInput,
                disabled && styles.noteInputDisabled,
              ]}
            />
            <Text style={styles.charCount}>
              {note.length}/{NOTE_MAX_LENGTH}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  chipsContainer: {
    gap: 12,
  },
  categorySection: {
    gap: 8,
  },
  categoryTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginLeft: 4,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.full,
    backgroundColor: "#f8f7fb",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    minHeight: 40,
  },
  chipSelected: {
    backgroundColor: "#4f46e5",
    borderColor: "#4f46e5",
  },
  chipDisabled: {
    opacity: 0.5,
  },
  chipText: {
    fontSize: 13,
    fontFamily: typography.fontFamily,
    color: "#0f172a",
  },
  chipTextSelected: {
    color: "#fff",
    fontFamily: typography.fontFamilySemibold,
  },
  chipTextDisabled: {
    color: "#94a3b8",
  },
  allReasonsContainer: {
    gap: 16,
  },
  toggleButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    width: "100%",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: radius.xl,
    backgroundColor: "#f8f7fb",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
  },
  toggleButtonDisabled: {
    opacity: 0.5,
  },
  toggleButtonText: {
    fontSize: 14,
    fontFamily: typography.fontFamilySemibold,
    color: "#4f46e5",
  },
  toggleButtonTextDisabled: {
    color: "#94a3b8",
  },
  noteContainer: {
    gap: 8,
  },
  noteTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.xl,
    backgroundColor: "#f8f7fb",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
  },
  noteTriggerDisabled: {
    opacity: 0.5,
  },
  noteTriggerText: {
    flexDirection: "row",
    alignItems: "center",
    fontSize: 14,
    fontFamily: typography.fontFamilyMedium,
    color: "#94a3b8",
  },
  noteTriggerTextDisabled: {
    color: "#cbd5e1",
  },
  noteInputContainer: {
    gap: 8,
  },
  noteInput: {
    width: "100%",
    minHeight: 80,
    padding: 16,
    borderRadius: radius.xl,
    backgroundColor: "#f8f7fb",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    fontSize: 14,
    fontFamily: typography.fontFamily,
    color: "#0f172a",
    textAlignVertical: "top",
  },
  noteInputDisabled: {
    opacity: 0.5,
    backgroundColor: "#f1f5f9",
  },
  charCount: {
    alignSelf: "flex-end",
    fontSize: 11,
    fontFamily: typography.fontFamily,
    color: "#94a3b8",
  },
});

export default ReasonChipPicker;