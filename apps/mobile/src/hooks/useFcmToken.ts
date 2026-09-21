import { useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { authApi } from "@/services/api";
import { getFcmToken, onForegroundMessage } from "@/services/notifications";

export function useFcmToken() {
  const { user, accessToken, isLoading } = useAuth();
  const { toast } = useToast();
  const hasRun = useRef(false);

  useEffect(() => {
    if (isLoading || !user || !accessToken) return;

    if (!hasRun.current) {
      hasRun.current = true;

      getFcmToken()
        .then((token) => {
          if (!token) return;
          return authApi.registerFcmToken(token);
        })
        .catch((error) => {
          console.error("Failed to register FCM token:", error);
        });
    }

    const unsubscribe = onForegroundMessage(({ title, body }) => {
      if (body) toast(body, { title: title || "PocketWise", type: "info" });
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [isLoading, user, accessToken, toast]);
}