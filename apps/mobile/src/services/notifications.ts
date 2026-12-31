import { Platform, TurboModuleRegistry } from "react-native";
import Constants from "expo-constants";

let messagingModule: typeof import("@react-native-firebase/messaging") | null;
let warnedAboutUnavailableFirebase = false;

function firebaseMessaging() {
  const inExpoGo = Constants.appOwnership === "expo";
  if (Platform.OS === "web" || inExpoGo) return null;
  const hasFirebaseNativeModules =
    TurboModuleRegistry.get("NativeRNFBTurboApp") &&
    TurboModuleRegistry.get("NativeRNFBTurboMessaging");
  if (!hasFirebaseNativeModules) {
    if (!warnedAboutUnavailableFirebase) {
      warnedAboutUnavailableFirebase = true;
      console.warn(
        "Firebase Messaging is disabled because its native modules are not linked. Use an Expo development build to enable push notifications.",
      );
    }
    return null;
  }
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