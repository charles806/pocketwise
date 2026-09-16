import React, { useMemo } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bell, Target, ArrowLeftRight, Loader } from "lucide-react-native";
import { useNotifications, Notification } from "@/hooks/useNotifications";

function formatTimeAgo(dateStr: string) {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHrs = Math.floor(diffMins / 60);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHrs < 24) return `${diffHrs}h ago`;

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function getDateLabel(dateStr: string) {
  const now = new Date();
  const date = new Date(dateStr);

  if (date.toDateString() === now.toDateString()) return "Today";
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getDateKey(dateStr: string) {
  return new Date(dateStr).toDateString();
}

function groupByDate(
  notifications: Notification[],
): [string, Notification[]][] {
  const groups = new Map<string, { label: string; items: Notification[] }>();

  for (const n of notifications) {
    const key = getDateKey(n.createdAt);
    const label = getDateLabel(n.createdAt);
    if (!groups.has(key)) groups.set(key, { label, items: [] });
    groups.get(key)!.items.push(n);
  }

  const todayKey = getDateKey(new Date().toISOString());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getDateKey(yesterday.toISOString());

  const sorted = Array.from(groups.entries()).sort(([aKey], [bKey]) => {
    if (aKey === todayKey) return -1;
    if (bKey === todayKey) return 1;
    if (aKey === yesterdayKey) return -1;
    if (bKey === yesterdayKey) return 1;
    return new Date(bKey).getTime() - new Date(aKey).getTime();
  });

  return sorted.map(
    ([, group]) => [group.label, group.items] as [string, Notification[]],
  );
}

function categoryConfig(category: string) {
  switch (category) {
    case "GOAL":
      return { icon: Target, bg: "#eef2ff", color: "#4f46e5" };
    case "TRANSACTION":
      return { icon: ArrowLeftRight, bg: "#d1fae5", color: "#059669" };
    default:
      return { icon: Bell, bg: "#f1f5f9", color: "#475569" };
  }
}

const SkeletonRow = () => (
  <View style={styles.skeletonRow} />
);

const Page = () => {
  const insets = useSafeAreaInsets();
  const {
    notifications,
    loading,
    unreadCount,
    markAsRead,
    markAllAsRead,
    markingAll,
    refetch,
  } = useNotifications();

  const groups = useMemo(() => groupByDate(notifications), [notifications]);

  return (
    <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
      <StatusBar style="dark" backgroundColor="#ffffff" />
      <View
        style={[styles.pageHeader, { height: insets.top + 73, paddingTop: insets.top }]}
      >
        <View style={styles.titleWrap}>
          <Text style={styles.pageTitle}>
            Notifications
          </Text>
          <Text style={styles.pageSubtitle}>
            Stay updated on your activity
          </Text>
        </View>
        {unreadCount > 0 && !markingAll && (
          <Pressable
            onPress={markAllAsRead}
            accessibilityLabel="Mark all notifications as read"
            style={({ pressed }) => [styles.headerAction, pressed && styles.pressed]}
          >
            <Text style={styles.headerActionText}>
              Mark all as read
            </Text>
          </Pressable>
        )}
        {markingAll && (
          <View
            style={styles.headerAction}
          >
            <ActivityIndicator color="#fff" size="small" />
            <Text style={styles.headerActionText}>
              Marking...
            </Text>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.loadingList}>
          {[1, 2, 3, 4].map((i) => (
            <SkeletonRow key={i} />
          ))}
        </View>
      ) : notifications.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconWrap}>
            <Bell size={28} color="#4f46e5" />
          </View>
          <Text style={styles.emptyTitle}>
            No notifications yet
          </Text>
          <Text style={styles.emptySubtitle}>
            We'll notify you about transfers, goal progress, and more
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
        >
          {groups.map(([label, notifs]) => (
            <View key={label} style={styles.dateGroup}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionLabel}>{label}</Text>
                <View style={styles.countPill}>
                  <Text style={styles.countText}>{notifs.length}</Text>
                </View>
              </View>
              <View style={styles.notificationStack}>
                {notifs.map((n) => {
                  const cfg = categoryConfig(n.category);
                  const Icon = cfg.icon;
                  return (
                    <Pressable
                      key={n.id}
                      onPress={() => {
                        if (!n.isRead) markAsRead(n.id);
                      }}
                      accessibilityLabel={`${n.title}. ${n.isRead ? "Read" : "Unread"}`}
                      style={({ pressed }) => [
                        styles.notificationCard,
                        !n.isRead && styles.unreadCard,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={[styles.iconWrap, { backgroundColor: cfg.bg }]}>
                        <Icon size={20} color={cfg.color} />
                      </View>
                      <View style={styles.notificationText}>
                        <Text style={[styles.notificationTitle, !n.isRead && styles.unreadTitle]} numberOfLines={1}>
                          {n.title}
                        </Text>
                        <Text style={styles.notificationMessage} numberOfLines={2}>
                          {n.message}
                        </Text>
                      </View>
                      <View style={styles.notificationMeta}>
                        <Text style={styles.timeText}>
                          {formatTimeAgo(n.createdAt)}
                        </Text>
                        {!n.isRead && (
                          <View style={styles.unreadDot} />
                        )}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  loadingList: { paddingHorizontal: 20, paddingTop: 16 },
  skeletonRow: {
    height: 76,
    backgroundColor: "#e9eef5",
    borderRadius: 16,
    marginBottom: 10,
  },
  listContent: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 100, gap: 22 },
  dateGroup: { gap: 10 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  countPill: {
    minWidth: 24,
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eef2ff",
  },
  countText: { fontSize: 11, fontWeight: "800", color: "#4f46e5" },
  notificationStack: { gap: 10 },
  notificationCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 78,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    backgroundColor: "#ffffff",
  },
  unreadCard: {
    borderColor: "#c7d2fe",
    borderLeftWidth: 4,
    borderLeftColor: "#4f46e5",
    paddingLeft: 11,
    shadowColor: "#4f46e5",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 1,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  notificationText: { flex: 1, minWidth: 0 },
  notificationTitle: { fontFamily: "DMSans_600SemiBold", fontSize: 14, lineHeight: 19, fontWeight: "600", color: "#334155" },
  unreadTitle: { fontFamily: "DMSans_700Bold", fontWeight: "800", color: "#0f172a" },
  notificationMessage: { fontFamily: "DMSans_400Regular", fontSize: 12, lineHeight: 17, color: "#64748b", marginTop: 3 },
  notificationMeta: { alignItems: "flex-end", justifyContent: "space-between", minHeight: 42 },
  timeText: { fontFamily: "DMSans_500Medium", fontSize: 11, color: "#94a3b8" },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#4f46e5" },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eef2ff",
    marginBottom: 16,
  },
  emptyTitle: { fontFamily: "PlusJakartaSans_700Bold", fontSize: 16, lineHeight: 21, color: "#0f172a" },
  emptySubtitle: { fontFamily: "DMSans_400Regular", fontSize: 13, lineHeight: 19, color: "#94a3b8", textAlign: "center", maxWidth: 280, marginTop: 5 },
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
  headerAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#4f46e5",
    paddingHorizontal: 14,
    minHeight: 38,
    borderRadius: 19,
    shadowColor: "#4f46e5",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 2,
  },
  headerActionText: { fontFamily: "DMSans_700Bold", fontSize: 13, fontWeight: "700", color: "#ffffff" },
  pressed: { opacity: 0.75 },
});

export default Page;
