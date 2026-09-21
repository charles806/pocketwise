import { Platform } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";

let messagingModule: typeof import("@react-native-firebase/messaging") | null;

function firebaseMessaging() {
  const inExpoGo =
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
  if (Platform.OS === "web" || inExpoGo) return null;
  if (!messagingModule) {
    messagingModule = require("@react-native-firebase/messaging");
  }
  return messagingModule;
}

export async function requestNotificationPermission(): Promise<boolean> {
  const messaging = firebaseMessaging();
  if (!messaging) return false;
  try {
    const authStatus = await messaging.getMessaging().requestPermission();
    return (
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL
    );
  } catch {
    return false;
  }
}

export async function getFcmToken(): Promise<string | null> {
  const messaging = firebaseMessaging();
  if (!messaging) return null;
  try {
    const granted = await requestNotificationPermission();
    if (!granted) return null;
    return await messaging.getMessaging().getToken();
  } catch {
    return null;
  }
}

export function onForegroundMessage(
  handler: (payload: { title?: string; body?: string }) => void,
): () => void {
  const messaging = firebaseMessaging();
  if (!messaging) return () => {};
  return messaging.getMessaging().onMessage((message) => {
    const { title, body } = message.notification ?? {};
    if (body) handler({ title, body });
  });
}