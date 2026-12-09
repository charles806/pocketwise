import { queryOptions, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { notificationsApi } from "../services/api";
import type { Notification } from "@/types";

export type { Notification } from "@/types";

export const notificationListKey = (accessToken: string | null) => ["notifications", accessToken] as const;

const notificationListOptions = (accessToken: string | null) =>
  queryOptions({
    queryKey: notificationListKey(accessToken),
    queryFn: ({ signal }) => notificationsApi.list(signal),
    enabled: !!accessToken,
    retry: false,
  });

const countUnread = (notifications: Notification[]) =>
  notifications.filter((notification) => !notification.isRead).length;

export const useUnreadNotificationCount = (accessToken: string | null) => {
  const { data = 0 } = useQuery({ ...notificationListOptions(accessToken), select: countUnread });
  return data;
};

export const useNotifications = () => {
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const options = notificationListOptions(accessToken);
  const { queryKey } = options;
  const query = useQuery(options);

  const markAsRead = useMutation({
    mutationFn: notificationsApi.markRead,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (items) =>
        items?.map((item) => item.id === id ? { ...item, isRead: true } : item),
      );
      return { previous, queryKey };
    },
    onError: (_err, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(context.queryKey, context.previous);
      }
    },
  });

  const markAllAsRead = useMutation({
    mutationFn: notificationsApi.markAllRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey });
      toast("All marked as read", { type: "info" });
    },
    onError: (err: Error) => {
      toast(err.message, { type: "error" });
    },
  });

  return {
    notifications: query.data || [],
    loading: query.isLoading,
    refetch: query.refetch,
    unreadCount: countUnread(query.data ?? []),
    markAsRead: (id: string) => markAsRead.mutate(id),
    markAllAsRead: () => markAllAsRead.mutate(),
    markingAll: markAllAsRead.isPending,
  };
};
