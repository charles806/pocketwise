import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { Target, Shield, Brain, Sparkles } from "lucide-react-native";
import { authApi, ApiError } from "@/services/api";
import { ErrorModal } from "@/components/ui/ErrorModal";
import { StepHeader } from "./StepHeader";

const GOALS = [
  {
    id: "save_more",
    label: "Save more every month",
    description: "Build consistent savings habits automatically",
    color: "#059669",
    bg: "#ecfdf5",
  },
  {
    id: "emergency_fund",
    label: "Build an emergency fund",
    description: "Have money ready when life surprises you",
    color: "#d97706",
    bg: "#fffbeb",
  },
  {
    id: "spend_mindfully",
    label: "Spend more mindfully",
    description: "Know where every naira goes before it disappears",
    color: "#4f46e5",
    bg: "#eef2ff",
  },
  {
    id: "all",
    label: "All of the above",
    description: "Build complete financial discipline from day one",
    color: "#db2777",
    bg: "#fdf2f8",
  },
];

const GOAL_ICONS: Record<string, React.ReactNode> = {
  save_more: <Target size={20} color="#fff" />,
  emergency_fund: <Shield size={20} color="#fff" />,
  spend_mindfully: <Brain size={20} color="#fff" />,
  all: <Sparkles size={20} color="#fff" />,
};

const GOAL_STEP = 2;
const TOTAL_STEPS = 3;

export function GoalStep({ onComplete }: { onComplete: () => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await authApi.updateGoal(selected);
      onComplete();
    } catch (err) {
      setApiError(
        err instanceof ApiError
          ? err.message
          : "We couldn't connect to the server. Check your internet connection and try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#fff" }}>
      <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: 24, paddingBottom: 16 }}>
          <StepHeader
            step={GOAL_STEP}
            total={TOTAL_STEPS}
            title="What's your #1 money goal?"
            subtitle="Your AI coach will personalise tips based on this."
          />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 24, gap: 10, paddingBottom: 16 }}
          showsVerticalScrollIndicator={false}
        >
          {GOALS.map((goal) => {
            const isSelected = selected === goal.id;
            return (
              <TouchableOpacity
                key={goal.id}
                onPress={() => setSelected(goal.id)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  padding: 14,
                  borderRadius: 16,
                  borderWidth: 2,
                  borderColor: isSelected ? goal.color : "#e2e8f0",
                  backgroundColor: isSelected ? goal.bg : "#fff",
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 12,
                    backgroundColor: isSelected ? goal.color : "#f1f5f9",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {GOAL_ICONS[goal.id]}
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "600",
                      color: isSelected ? goal.color : "#0f172a",
                    }}
                  >
                    {goal.label}
                  </Text>
                  <Text style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>
                    {goal.description}
                  </Text>
                </View>
                <View
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    borderWidth: 2,
                    borderColor: isSelected ? goal.color : "#cbd5e1",
                    backgroundColor: isSelected ? goal.color : "transparent",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {isSelected && (
                    <View
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: "#fff",
                      }}
                    />
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={{ padding: 24, gap: 8 }}>
        <TouchableOpacity
          onPress={handleConfirm}
          disabled={!selected || saving}
          style={{
            backgroundColor: selected ? "#4f46e5" : "#94a3b8",
            borderRadius: 16,
            paddingVertical: 14,
            alignItems: "center",
            flexDirection: "row",
            justifyContent: "center",
            gap: 8,
          }}
        >
          {saving && <ActivityIndicator color="#fff" size="small" />}
          <Text style={{ color: "#fff", fontSize: 14, fontWeight: "700" }}>
            {saving ? "Saving..." : "Set My Goal →"}
          </Text>
        </TouchableOpacity>
      </View>

      <ErrorModal
        visible={!!apiError}
        title="Couldn't save your goal"
        message={apiError ?? ""}
        onRetry={() => {
          setApiError(null);
          handleConfirm();
        }}
        onClose={() => {}}
      />
    </View>
  );
}

export default GoalStep;