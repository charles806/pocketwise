import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Pressable,
  StyleSheet,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  Target,
  Plus,
  CheckCircle,
  Repeat,
  Pause as PauseIcon,
  X,
} from "lucide-react-native";
import {
  useGoals,
  useContributeToGoal,
  useCompleteGoal,
  useAutoContributeGoal,
  usePauseGoal,
} from "@/hooks/useGoals";
import { ContributeToGoalModal } from "@/components/ContributeToGoalModal";
import { ConfirmCompleteModal } from "@/components/ConfirmCompleteModal";
import { AutoContributeModal } from "@/components/AutoContributeModal";
import { PauseGoalModal } from "@/components/PauseGoalModal";

function formatNaira(amount: number) {
  return `₦${(amount ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

interface Goal {
  id: string;
  title: string;
  targetAmount: string;
  currentAmount: string;
  deadline: string | null;
  status: string;
  isCompleted: boolean;
  daysRemaining: number | null;
  progress: number;
  autoContribute: boolean;
  weeklyAmount: string | null;
}

function GoalBadge({ goal }: { goal: Goal }) {
  if (goal.isCompleted) {
    return (
      <View
        style={styles.badgeSuccess}
      >
        <CheckCircle size={12} color="#047857" />
        <Text style={styles.badgeSuccessText}>
          Completed
        </Text>
      </View>
    );
  }
  if (goal.daysRemaining === null) return null;
  if (goal.daysRemaining > 7) {
    return (
      <View
        style={styles.badgeNeutral}
      >
        <Text style={styles.badgeNeutralText}>
          {goal.daysRemaining} days left
        </Text>
      </View>
    );
  }
  if (goal.daysRemaining > 0) {
    return (
      <View
        style={styles.badgeWarning}
      >
        <Text style={styles.badgeWarningText}>
          {goal.daysRemaining} days left
        </Text>
      </View>
    );
  }
  return (
    <View
      style={styles.badgeDanger}
    >
      <Text style={styles.badgeDangerText}>
        Overdue
      </Text>
    </View>
  );
}

function GoalCard({
  goal,
  onAddMoney,
  onComplete,
  onAutoContribute,
  onPause,
  completing,
}: {
  goal: Goal;
  onAddMoney: () => void;
  onComplete: () => void;
  onAutoContribute: () => void;
  onPause: () => void;
  completing: boolean;
}) {
  const current = Number(goal.currentAmount);
  const target = Number(goal.targetAmount);
  const progress = goal.progress;
  const isPaused = goal.status === "paused";

  return (
    <View style={styles.goalCard}>
      {isPaused && (
        <View style={styles.pausedOverlay}>
          <View style={styles.pausedPill}>
            <PauseIcon size={20} color="#fff" />
            <Text style={styles.pausedText}>Paused</Text>
          </View>
        </View>
      )}

      <View style={styles.goalTopRow}>
        <Text style={styles.goalTitle} numberOfLines={1}>
          {goal.title}
        </Text>
        <View style={styles.goalActions}>
          {!goal.isCompleted && (
            <>
              <Pressable
                onPress={onAutoContribute}
                accessibilityLabel="Configure automatic contributions"
                style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
              >
                <Repeat
                  size={14}
                  color={goal.autoContribute ? "#4f46e5" : "#94a3b8"}
                />
              </Pressable>
              <Pressable
                onPress={onPause}
                accessibilityLabel={goal.status === "paused" ? "Resume goal" : "Pause goal"}
                style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
              >
                <PauseIcon
                  size={14}
                  color={goal.status === "paused" ? "#d97706" : "#94a3b8"}
                />
              </Pressable>
            </>
          )}
          <GoalBadge goal={goal} />
        </View>
      </View>

      <View style={styles.progressSection}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.min(progress, 100)}%` }]} />
        </View>
        <View style={styles.progressMeta}>
          <Text style={styles.progressText}>
            {formatNaira(current)} of {formatNaira(target)}
          </Text>
          <Text style={styles.progressText}>
            {Math.round(progress)}%
          </Text>
        </View>
      </View>

      {!goal.isCompleted && (
        <View style={styles.buttonRow}>
          <Pressable
            onPress={onAddMoney}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
          >
            <Plus size={15} color="#475569" />
            <Text style={styles.secondaryButtonText}>Add Money</Text>
          </Pressable>
          {current > 0 && progress >= 80 ? (
            <Pressable
              onPress={onComplete}
              disabled={completing}
              style={({ pressed }) => [styles.completeButton, completing && styles.disabledButton, pressed && styles.pressed]}
            >
              <CheckCircle size={15} color={completing ? "#94a3b8" : "#059669"} />
              <Text style={[styles.completeButtonText, completing && styles.disabledButtonText]}>
                {completing ? "Completing..." : "Complete"}
              </Text>
            </Pressable>
          ) : current > 0 && progress < 80 ? (
            <View style={styles.disabledButtonWrap}>
              <Pressable
                disabled
                style={styles.disabledButton}
              >
                <CheckCircle size={15} color="#94a3b8" />
                <Text style={styles.disabledButtonText}>
                  Complete
                </Text>
              </Pressable>
              <Text style={styles.helperText}>
                Reach 80% to complete (currently {Math.floor(progress)}%)
              </Text>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}

const Page = () => {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { goals, unallocatedSavings, loading, refetch } = useGoals();
  const contributeMutation = useContributeToGoal();
  const completeMutation = useCompleteGoal();
  const autoContributeMutation = useAutoContributeGoal();
  const pauseMutation = usePauseGoal();

  const [contributingGoal, setContributingGoal] = useState<Goal | null>(null);
  const [confirmGoal, setConfirmGoal] = useState<Goal | null>(null);
  const [autoContributeGoal, setAutoContributeGoal] = useState<Goal | null>(
    null,
  );
  const [pauseGoal, setPauseGoal] = useState<Goal | null>(null);
  const [completingIds] = useState<Set<string>>(new Set());

  const activeGoals = goals.filter((g: Goal) => g.status !== "paused");
  const pausedGoals = goals.filter((g: Goal) => g.status === "paused");

  return (
    <View style={styles.root}>
      <StatusBar style="dark" backgroundColor="#ffffff" />
      <View style={[styles.pageHeader, { height: insets.top + 73, paddingTop: insets.top }]}>
        <View style={styles.titleWrap}>
          <Text style={styles.pageTitle}>Savings Goals</Text>
          <Text style={styles.pageSubtitle}>Track what you're saving toward</Text>
        </View>
        <Pressable
          onPress={() => router.push("/goals/create" as any)}
          accessibilityLabel="Create a new savings goal"
          style={({ pressed }) => [styles.newGoalButton, pressed && styles.pressed]}
        >
          <Plus size={16} color="#fff" />
          <Text style={styles.newGoalButtonText}>
            New Goal
          </Text>
        </Pressable>
      </View>

      {!loading && (
        <View style={styles.allocationBanner}>
          <Target size={17} color="#4f46e5" />
          <Text style={styles.allocationText}>
            {unallocatedSavings > 0
              ? `${formatNaira(unallocatedSavings)} available to allocate to your goals`
              : "No unallocated savings available"}
          </Text>
        </View>
      )}

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color="#4f46e5" size="large" />
        </View>
      ) : goals.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconWrap}>
            <Target size={28} color="#94a3b8" />
          </View>
          <Text style={styles.emptyTitle}>
            No savings goals yet
          </Text>
          <Text style={styles.emptySubtitle}>
            Create your first goal and start tracking your progress
          </Text>
          <Pressable
            onPress={() => router.push("/goals/create" as any)}
            style={({ pressed }) => [styles.emptyButton, pressed && styles.pressed]}
          >
            <Plus size={16} color="#fff" />
            <Text style={styles.emptyButtonText}>
              Create Goal
            </Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.goalList}>
          <View style={styles.goalListHeader}>
            <Text style={styles.goalListTitle}>Active goals</Text>
            <View style={styles.countPill}>
              <Text style={styles.countText}>{activeGoals.length}</Text>
            </View>
          </View>
          {activeGoals.map((goal: Goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onAddMoney={() => setContributingGoal(goal)}
              onComplete={() => setConfirmGoal(goal)}
              onAutoContribute={() => setAutoContributeGoal(goal)}
              onPause={() => setPauseGoal(goal)}
              completing={completingIds.has(goal.id)}
            />
          ))}

          {pausedGoals.length > 0 && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionLabel}>Paused</Text>
                <View style={styles.countPill}>
                  <Text style={styles.countText}>{pausedGoals.length}</Text>
                </View>
              </View>
              {pausedGoals.map((goal: Goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  onAddMoney={() => setContributingGoal(goal)}
                  onComplete={() => setConfirmGoal(goal)}
                  onAutoContribute={() => setAutoContributeGoal(goal)}
                  onPause={() => setPauseGoal(goal)}
                  completing={false}
                />
              ))}
            </>
          )}
        </ScrollView>
      )}

      {contributingGoal && (
        <ContributeToGoalModal
          goal={{ id: contributingGoal.id, title: contributingGoal.title }}
          unallocatedSavings={unallocatedSavings}
          onClose={() => setContributingGoal(null)}
          onSuccess={(amount) => {
            contributeMutation.mutate({ goalId: contributingGoal.id, amount });
            setContributingGoal(null);
          }}
        />
      )}

      {confirmGoal && (
        <ConfirmCompleteModal
          goal={{
            id: confirmGoal.id,
            title: confirmGoal.title,
            currentAmount: confirmGoal.currentAmount,
          }}
          onClose={() => setConfirmGoal(null)}
          onConfirm={async () => {
            await completeMutation.mutateAsync(confirmGoal.id);
            setConfirmGoal(null);
          }}
        />
      )}

      {autoContributeGoal && (
        <AutoContributeModal
          goal={{
            id: autoContributeGoal.id,
            title: autoContributeGoal.title,
            autoContribute: autoContributeGoal.autoContribute,
            weeklyAmount: autoContributeGoal.weeklyAmount,
          }}
          onClose={() => setAutoContributeGoal(null)}
          onSave={async (autoContribute, weeklyAmount) => {
            await autoContributeMutation.mutateAsync({
              goalId: autoContributeGoal.id,
              autoContribute,
              weeklyAmount,
            });
            setAutoContributeGoal(null);
          }}
        />
      )}

      {pauseGoal && (
        <PauseGoalModal
          goal={{ id: pauseGoal.id, title: pauseGoal.title }}
          onClose={() => setPauseGoal(null)}
          onConfirm={async () => {
            await pauseMutation.mutateAsync(pauseGoal.id);
            setPauseGoal(null);
          }}
        />
      )}
    </View>
  );
};

export default Page;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#f8fafc" },
  pageHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  titleWrap: { flex: 1, paddingRight: 12 },
  pageTitle: { fontFamily: "PlusJakartaSans_800ExtraBold", fontSize: 26, lineHeight: 32, color: "#0f172a" },
  pageSubtitle: { fontFamily: "DMSans_400Regular", fontSize: 13, lineHeight: 19, color: "#64748b", marginTop: 4 },
  newGoalButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#4f46e5",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 19,
    shadowColor: "#4f46e5",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 2,
  },
  newGoalButtonText: { fontSize: 13, fontFamily: "PlusJakartaSans_500Medium", color: "#ffffff" },
  allocationBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#eef2ff",
    borderWidth: 1,
    borderColor: "#c7d2fe",
    borderRadius: 14,
  },
  allocationText: { fontFamily: "PlusJakartaSans_600SemiBold", flex: 1, fontSize: 13, lineHeight: 18, color: "#334155" },
  bannerLabel: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "#ffffff",
  },
  bannerLabelText: { fontSize: 9, fontFamily: "PlusJakartaSans_800ExtraBold", color: "#4f46e5" },
  goalList: { paddingHorizontal: 20, paddingTop: 2, paddingBottom: 100, gap: 12 },
  goalListHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 1 },
  goalListTitle: { fontFamily: "PlusJakartaSans_800ExtraBold", fontSize: 13, lineHeight: 18, fontWeight: "800", color: "#64748b" },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12, marginBottom: 2 },
  countPill: {
    minWidth: 23,
    height: 21,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eef2ff",
  },
  countText: { fontSize: 11, fontWeight: "800", color: "#4f46e5" },
  goalCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 16,
    position: "relative",
  },
  pausedOverlay: {
    position: "absolute",
    inset: 0,
    zIndex: 10,
    backgroundColor: "rgba(255,255,255,0.7)",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  pausedPill: {
    backgroundColor: "rgba(15,23,42,0.8)",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    gap: 6,
  },
  pausedText: { fontFamily: "DMSans_700Bold", fontSize: 12, fontWeight: "700", color: "#ffffff" },
  goalTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  goalTitle: { flex: 1, fontFamily: "PlusJakartaSans_700Bold", fontSize: 15, lineHeight: 20, color: "#0f172a" },
  goalActions: { flexDirection: "row", alignItems: "center", gap: 2, marginLeft: 8 },
  iconButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f8fafc",
  },
  progressSection: { marginTop: 14 },
  progressTrack: {
    height: 8,
    backgroundColor: "#eef2f7",
    borderRadius: 999,
    overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: "#4f46e5", borderRadius: 999 },
  progressMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
  },
  progressText: { fontFamily: "DMSans_500Medium", fontSize: 12, lineHeight: 17, color: "#64748b" },
  buttonRow: { flexDirection: "row", gap: 8, marginTop: 14 },
  secondaryButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 42,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    backgroundColor: "#ffffff",
  },
  secondaryButtonText: { fontFamily: "DMSans_700Bold", fontSize: 12, fontWeight: "700", color: "#334155" },
  completeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 42,
    borderWidth: 1,
    borderColor: "#a7f3d0",
    borderRadius: 12,
    backgroundColor: "#ecfdf5",
  },
  completeButtonText: { fontFamily: "DMSans_700Bold", fontSize: 12, fontWeight: "700", color: "#059669" },
  disabledButtonWrap: { flex: 1 },
  disabledButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    backgroundColor: "#f8fafc",
    opacity: 0.7,
  },
  disabledButtonText: { fontFamily: "DMSans_700Bold", fontSize: 12, fontWeight: "700", color: "#94a3b8" },
  helperText: { fontFamily: "DMSans_400Regular", fontSize: 10, lineHeight: 14, color: "#94a3b8", textAlign: "center", marginTop: 4 },
  badgeSuccess: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#d1fae5",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeSuccessText: { fontFamily: "DMSans_700Bold", fontSize: 11, fontWeight: "700", color: "#047857" },
  badgeNeutral: { backgroundColor: "#f1f5f9", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeNeutralText: { fontFamily: "DMSans_700Bold", fontSize: 11, fontWeight: "700", color: "#475569" },
  badgeWarning: { backgroundColor: "#fef3c7", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeWarningText: { fontFamily: "DMSans_700Bold", fontSize: 11, fontWeight: "700", color: "#b45309" },
  badgeDanger: { backgroundColor: "#ffe4e6", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeDangerText: { fontFamily: "DMSans_700Bold", fontSize: 11, fontWeight: "700", color: "#be123c" },
  centerState: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: { fontFamily: "PlusJakartaSans_700Bold", fontSize: 16, lineHeight: 21, color: "#0f172a", marginBottom: 4 },
  emptySubtitle: { fontFamily: "DMSans_400Regular", fontSize: 13, lineHeight: 19, color: "#94a3b8", textAlign: "center", marginBottom: 22 },
  emptyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#4f46e5",
    paddingHorizontal: 18,
    minHeight: 44,
    borderRadius: 14,
  },
  emptyButtonText: { fontFamily: "DMSans_700Bold", fontSize: 13, fontWeight: "700", color: "#ffffff" },
  sectionLabel: { fontFamily: "DMSans_600SemiBold", fontSize: 13, lineHeight: 18, fontWeight: "800", color: "#64748b" },
  pressed: { opacity: 0.75 },
});
