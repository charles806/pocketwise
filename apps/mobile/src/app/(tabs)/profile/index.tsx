import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import {
  Camera,
  Copy,
  Check,
  Eye,
  EyeOff,
  ArrowRight,
  LogOut,
  Images,
} from "lucide-react-native";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useToast } from "@/context/ToastContext";
import { Avatar } from "@/components/ui/Avatar";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { colors, radius, spacing, typography } from "@/constants/theme";

const WALLET_COLORS: Record<string, string> = {
  spend: "#4f46e5",
  savings: "#10b981",
  emergency: "#f43f5e",
  flex: "#f59e0b",
};

const WALLET_LABELS: Record<string, string> = {
  spend: "Spend",
  savings: "Savings",
  emergency: "Emergency",
  flex: "Flex",
};

const Page = () => {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const {
    split,
    setSplit,
    splitLoading,
    splitDirty,
    splitTotal,
    saveSplit,
    uploading,
    uploadAvatar,
    updateProfile,
    changePassword,
    SPLIT_RANGES,
  } = useProfile();

  const [profile, setProfile] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    userName: "",
  });
  const [initialProfile, setInitialProfile] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    userName: "",
  });
  const [pw, setPw] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [showPw, setShowPw] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [copied, setCopied] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [avatarPickerVisible, setAvatarPickerVisible] = useState(false);

  useEffect(() => {
    if (user) {
      const p = {
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        phone: user.phone || "",
        userName: user.userName || "",
      };
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sync form state to login
      setProfile(p);
      setInitialProfile(p);
    }
  }, [user]);

  const isProfileDirty =
    profile.firstName !== initialProfile.firstName ||
    profile.lastName !== initialProfile.lastName ||
    profile.phone !== initialProfile.phone ||
    profile.userName !== initialProfile.userName;

  const handleProfileSubmit = async () => {
    setSavingProfile(true);
    const ok = await updateProfile(profile);
    if (ok) setInitialProfile(profile);
    setSavingProfile(false);
  };

  const handlePasswordSubmit = async () => {
    setSavingPw(true);
    await changePassword(pw);
    setSavingPw(false);
    setPw({ currentPassword: "", newPassword: "", confirmNewPassword: "" });
  };

  const updateSplit = (key: string, val: number) => {
    const range = SPLIT_RANGES[key];
    if (!range) return;
    setSplit((prev) => {
      const otherTotal = Object.entries(prev)
        .filter(([entryKey]) => entryKey !== key)
        .reduce((total, [, value]) => total + value, 0);
      const max = Math.min(range.max, Math.max(0, 100 - otherTotal));
      return { ...prev, [key]: Math.min(max, Math.max(range.min, val)) };
    });
  };

  const getSplitMax = (key: keyof typeof split) => {
    const range = SPLIT_RANGES[key];
    const otherTotal = Object.entries(split)
      .filter(([entryKey]) => entryKey !== key)
      .reduce((total, [, value]) => total + value, 0);
    return Math.min(range.max, Math.max(0, 100 - otherTotal));
  };

  const copyAccountNumber = async () => {
    if (user?.accountNumber) {
      try {
        await Clipboard.setStringAsync(user.accountNumber);
      } catch (error) {
        toast(
          error instanceof Error ? error.message : "Couldn't copy account number.",
          { type: "error" },
        );
        return;
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const pickAvatar = async (source: "camera" | "library") => {
    try {
      const permission =
        source === "camera"
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        toast(
          source === "camera"
            ? "Allow camera access to take a profile photo."
            : "Allow photo access to choose a profile picture.",
          { type: "warning" },
        );
        return;
      }

      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        base64: true,
        ...(source === "camera" ? { cameraType: ImagePicker.CameraType.front } : {}),
      };
      const result =
        source === "camera"
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled) return;

      const asset = result.assets[0];
      if (!asset?.base64) {
        toast("The selected image couldn't be read. Please try another photo.", {
          type: "error",
        });
        return;
      }
      const mimeType = asset.mimeType?.toLowerCase();
      if (!mimeType || !["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
        toast("Choose a JPEG, PNG, or WebP image.", { type: "error" });
        return;
      }
      await uploadAvatar(`data:${mimeType};base64,${asset.base64}`);
    } catch (error) {
      toast(
        error instanceof Error ? error.message : "Couldn't select a profile photo.",
        { type: "error" },
      );
    }
  };

  const handleChangeAvatar = () => {
    setAvatarPickerVisible(true);
  };

  const pwAllFilled =
    pw.currentPassword && pw.newPassword && pw.confirmNewPassword;

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
      <View
        style={{
          justifyContent: "center",
          paddingHorizontal: 20,
          minHeight: 73,
          backgroundColor: "#ffffff",
          borderBottomWidth: 1,
          borderBottomColor: "#e2e8f0",
        }}
      >
        <Text style={{ fontFamily: "PlusJakartaSans_800ExtraBold", fontSize: 26, lineHeight: 32, color: "#0f172a" }}>
          My Profile
        </Text>
        <Text style={{ fontFamily: "DMSans_400Regular", fontSize: 13, lineHeight: 19, color: "#64748b", marginTop: 4 }}>
          Manage your account and preferences
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={styles.screenContent}
      >
        {/* Avatar Section */}
        <View
          style={{
            backgroundColor: "#fff",
            borderRadius: 16,
            borderWidth: 1,
            borderColor: "#e2e8f0",
            padding: 20,
            alignItems: "center",
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Change profile photo"
            disabled={uploading}
            onPress={handleChangeAvatar}
            style={{ position: "relative", marginBottom: 16 }}
          >
            <Avatar
              uri={user?.profilePicture}
              firstName={user?.firstName}
              lastName={user?.lastName}
              size={80}
            />
            <View style={styles.avatarAction}>
              {uploading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Camera size={15} color="#fff" />
              )}
            </View>
          </Pressable>
          <Text style={{ fontFamily: "PlusJakartaSans_700Bold", fontSize: 18, color: "#0f172a" }}>
            {user?.firstName} {user?.lastName}
          </Text>
          <Text style={{ fontFamily: "DMSans_400Regular", fontSize: 13, color: "#64748b", marginTop: 2 }}>
            @{user?.userName}
          </Text>
          {user?.accountNumber && (
            <View style={styles.accountNumberWrap}>
              <Text
                style={{
                  fontFamily: "DMSans_600SemiBold",
                  fontSize: 10,
                  color: "#64748b",
                  textTransform: "uppercase",
                  letterSpacing: 0.6,
                }}
              >
                PocketWise account number
              </Text>
              <TouchableOpacity
                onPress={copyAccountNumber}
                accessibilityRole="button"
                accessibilityLabel={`Copy account number ${user.accountNumber}`}
                style={styles.accountNumberButton}
              >
                <Text
                  style={{
                  fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
                  fontSize: 13,
                  color: "#334155",
                  fontWeight: "600",
                }}
                >
                  {user.accountNumber}
                </Text>
                {copied ? (
                  <Check size={15} color="#059669" />
                ) : (
                  <Copy size={15} color="#64748b" />
                )}
              </TouchableOpacity>
            </View>
          )}
          <View style={{ marginTop: 12 }}>
            <View
              style={{
                backgroundColor: "#d1fae5",
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                minWidth: 72,
                alignSelf: "center",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={{ fontFamily: "DMSans_600SemiBold", fontSize: 11, color: "#047857", textAlign: "center" }}
              >
                Tier {user?.kycTier ?? 1}
              </Text>
            </View>
            <Text
              style={{
                fontFamily: "DMSans_400Regular",
                fontSize: 11,
                color: "#94a3b8",
                textAlign: "center",
                marginTop: 4,
              }}
            >
              Tier {user?.kycTier ?? 1} — Basic access
            </Text>
            <TouchableOpacity
              accessibilityRole="link"
              onPress={() => router.push("/profile/kyc")}
              style={styles.kycProfileLink}
            >
              <Text style={styles.kycProfileLinkText}>
                {user?.kycTier && user.kycTier >= 1
                  ? "Verification settings"
                  : "Complete your KYC"}
              </Text>
              <ArrowRight size={14} color="#4f46e5" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Edit Profile */}
        <View
          style={{
            backgroundColor: "#fff",
            borderRadius: 18,
            borderWidth: 1,
            borderColor: "#e2e8f0",
            padding: 18,
          }}
        >
          <Text
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 15,
              color: "#0f172a",
              marginBottom: 16,
            }}
          >
            Edit Profile
          </Text>
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1, gap: 6 }}>
                <Text
                  style={{ fontFamily: "DMSans_600SemiBold", fontSize: 12, color: "#334155" }}
                >
                  First Name
                </Text>
                <TextInput
                  style={{
                    backgroundColor: "#f8fafc",
                    borderWidth: 1,
                    borderColor: "#e2e8f0",
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                    fontFamily: "DMSans_400Regular",
                    fontSize: 14,
                    color: "#0f172a",
                  }}
                  value={profile.firstName}
                  onChangeText={(t) =>
                    setProfile((p) => ({ ...p, firstName: t }))
                  }
                />
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <Text
                  style={{ fontFamily: "DMSans_600SemiBold", fontSize: 12, color: "#334155" }}
                >
                  Last Name
                </Text>
                <TextInput
                  style={{
                    backgroundColor: "#f8fafc",
                    borderWidth: 1,
                    borderColor: "#e2e8f0",
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                    fontFamily: "DMSans_400Regular",
                    fontSize: 14,
                    color: "#0f172a",
                  }}
                  value={profile.lastName}
                  onChangeText={(t) =>
                    setProfile((p) => ({ ...p, lastName: t }))
                  }
                />
              </View>
            </View>
            <View style={{ gap: 6 }}>
              <Text
                style={{ fontFamily: "DMSans_600SemiBold", fontSize: 12, color: "#334155" }}
              >
                Phone
              </Text>
              <TextInput
                style={{
                  backgroundColor: "#f8fafc",
                  borderWidth: 1,
                  borderColor: "#e2e8f0",
                  borderRadius: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  fontFamily: "DMSans_400Regular",
                  fontSize: 14,
                  color: "#0f172a",
                }}
                value={profile.phone}
                onChangeText={(t) => setProfile((p) => ({ ...p, phone: t }))}
              />
            </View>
            <View style={{ gap: 6 }}>
              <Text
                style={{ fontFamily: "DMSans_600SemiBold", fontSize: 12, color: "#334155" }}
              >
                Username
              </Text>
              <TextInput
                style={{
                  backgroundColor: "#f8fafc",
                  borderWidth: 1,
                  borderColor: "#e2e8f0",
                  borderRadius: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  fontFamily: "DMSans_400Regular",
                  fontSize: 14,
                  color: "#0f172a",
                }}
                value={profile.userName}
                onChangeText={(t) => setProfile((p) => ({ ...p, userName: t }))}
              />
            </View>
            <Pressable
              onPress={handleProfileSubmit}
              disabled={!isProfileDirty || savingProfile}
              style={({ pressed }) => [
                styles.primaryButton,
                !isProfileDirty && styles.disabledButton,
                pressed && styles.pressed,
              ]}
            >
              {savingProfile && <ActivityIndicator color="#fff" size="small" />}
              <Text style={{ fontFamily: "DMSans_600SemiBold", color: "#fff", fontSize: 13 }}>
                {savingProfile ? "Saving..." : "Save Changes"}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Change Password */}
        <View
          style={{
            backgroundColor: "#fff",
            borderRadius: 16,
            borderWidth: 1,
            borderColor: "#e2e8f0",
            padding: 18,
          }}
        >
          <Text
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 15,
              color: "#0f172a",
              marginBottom: 16,
            }}
          >
            Change Password
          </Text>
          <View style={{ gap: 12 }}>
            {(["current", "new", "confirm"] as const).map((field) => {
              const label =
                field === "current"
                  ? "Current Password"
                  : field === "new"
                    ? "New Password"
                    : "Confirm New Password";
              const key =
                field === "confirm"
                  ? "confirmNewPassword"
                  : field === "current"
                    ? "currentPassword"
                    : "newPassword";
              const showKey =
                field === "current"
                  ? "current"
                  : field === "new"
                    ? "new"
                    : "confirm";
              return (
                <View key={field} style={{ gap: 6 }}>
                  <Text
                    style={{
                      fontFamily: "DMSans_600SemiBold",
                      fontSize: 12,
                      color: "#334155",
                    }}
                  >
                    {label}
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      backgroundColor: "#f8fafc",
                      borderWidth: 1,
                      borderColor: "#e2e8f0",
                      borderRadius: 12,
                      paddingHorizontal: 16,
                    }}
                  >
                    <TextInput
                      style={{
                        flex: 1,
                        paddingVertical: 10,
                        fontFamily: "DMSans_400Regular",
                        fontSize: 14,
                        color: "#0f172a",
                      }}
                      value={pw[key]}
                      onChangeText={(t) => setPw((p) => ({ ...p, [key]: t }))}
                      secureTextEntry={!showPw[showKey]}
                      placeholder="••••••••"
                      placeholderTextColor="#94a3b8"
                    />
                    <TouchableOpacity
                      onPress={() =>
                        setShowPw((p) => ({ ...p, [showKey]: !p[showKey] }))
                      }
                      style={{ padding: 4 }}
                    >
                      {showPw[showKey] ? (
                        <EyeOff size={18} color="#94a3b8" />
                      ) : (
                        <Eye size={18} color="#94a3b8" />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
            <Pressable
              onPress={handlePasswordSubmit}
              disabled={!pwAllFilled || savingPw}
              style={({ pressed }) => [
                styles.primaryButton,
                !pwAllFilled && styles.disabledButton,
                pressed && styles.pressed,
              ]}
            >
              {savingPw && <ActivityIndicator color="#fff" size="small" />}
              <Text style={{ fontFamily: "DMSans_600SemiBold", color: "#fff", fontSize: 13 }}>
                {savingPw ? "Updating..." : "Update Password"}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Transfer PIN */}
        <View
          style={{
            backgroundColor: "#fff",
            borderRadius: 16,
            borderWidth: 1,
            borderColor: "#e2e8f0",
            padding: 18,
          }}
        >
          <Text
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 15,
              color: "#0f172a",
              marginBottom: 8,
            }}
          >
            Transfer PIN
          </Text>
          <Text style={{ fontFamily: "DMSans_400Regular", fontSize: 13, color: "#64748b", marginBottom: 16 }}>
            Change your transfer PIN or reset it if you&apos;ve forgotten it.
          </Text>
          <View style={{ gap: 8 }}>
            <TouchableOpacity
              onPress={() => router.push("/profile/change-pin" as any)}
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                backgroundColor: "#f8fafc",
                borderWidth: 1,
                borderColor: "#e2e8f0",
                borderRadius: 12,
                padding: 16,
              }}
            >
              <Text
                style={{ fontFamily: "DMSans_500Medium", fontSize: 13, color: "#334155" }}
              >
                Change PIN
              </Text>
              <ArrowRight size={16} color="#94a3b8" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push("/profile/forgot-pin" as any)}
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                backgroundColor: "#f8fafc",
                borderWidth: 1,
                borderColor: "#e2e8f0",
                borderRadius: 12,
                padding: 16,
              }}
            >
              <Text
                style={{ fontFamily: "DMSans_500Medium", fontSize: 13, color: "#334155" }}
              >
                Forgot PIN?
              </Text>
              <ArrowRight size={16} color="#94a3b8" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Wallet Split */}
        <View
          style={{
            backgroundColor: "#fff",
            borderRadius: 16,
            borderWidth: 1,
            borderColor: "#e2e8f0",
            padding: 18,
          }}
        >
          <Text
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 15,
              color: "#0f172a",
              marginBottom: 16,
            }}
          >
            Wallet Split Configuration
          </Text>
          {splitLoading ? (
            <View style={{ alignItems: "center", paddingVertical: 24 }}>
              <ActivityIndicator color="#4f46e5" />
            </View>
          ) : (
            <View style={{ gap: 20 }}>
              {(
                [
                  "spendPercent",
                  "savingsPercent",
                  "emergencyPercent",
                  "flexPercent",
                ] as const
              ).map((key) => {
                const labelKey = key.replace("Percent", "");
                const label = WALLET_LABELS[labelKey];
                const color = WALLET_COLORS[labelKey];
                const max = getSplitMax(key);
                const isZero = split[key] === 0;
                return (
                  <View key={key}>
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        marginBottom: 6,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <View
                          style={{
                            width: 12,
                            height: 12,
                            borderRadius: 6,
                            backgroundColor: isZero ? "#cbd5e1" : color,
                          }}
                        />
                        <Text
                          style={{
                            fontFamily: "DMSans_500Medium",
                            fontSize: 13,
                            color: isZero ? "#94a3b8" : "#334155",
                          }}
                        >
                          {label}
                        </Text>
                      </View>
                      <Text style={{ fontFamily: "DMSans_700Bold", fontSize: 13, color: isZero ? "#94a3b8" : color }}>
                        {split[key]}%
                      </Text>
                    </View>
                    <View
                      style={{
                        height: 8,
                        backgroundColor: isZero ? "#e2e8f0" : "#f1f5f9",
                        borderRadius: 999,
                        overflow: "hidden",
                      }}
                    >
                      <View
                        style={{
                          height: "100%",
                          borderRadius: 999,
                          backgroundColor: isZero ? "#cbd5e1" : color,
                          width: `${max > 0 ? (split[key] / max) * 100 : 0}%`,
                        }}
                      />
                    </View>
                    <Text style={{ fontFamily: "DMSans_400Regular", fontSize: 10, color: "#94a3b8", marginTop: 4 }}>
                      {isZero ? "Not allocated" : `Up to ${max}% available`}
                    </Text>
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        marginTop: 4,
                      }}
                    >
                      <TouchableOpacity
                        disabled={split[key] <= SPLIT_RANGES[key].min}
                        onPress={() => updateSplit(key, split[key] - 5)}
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          backgroundColor: "#f1f5f9",
                          alignItems: "center",
                          justifyContent: "center",
                          opacity: split[key] <= SPLIT_RANGES[key].min ? 0.4 : 1,
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: "DMSans_700Bold",
                            fontSize: 14,
                            color: "#64748b",
                          }}
                        >
                          -
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        disabled={split[key] >= max}
                        onPress={() => updateSplit(key, split[key] + 5)}
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          backgroundColor: "#f1f5f9",
                          alignItems: "center",
                          justifyContent: "center",
                          opacity: split[key] >= max ? 0.4 : 1,
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: "DMSans_700Bold",
                            fontSize: 14,
                            color: "#64748b",
                          }}
                        >
                          +
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}

              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  borderTopWidth: 1,
                  borderTopColor: "#f1f5f9",
                  paddingTop: 16,
                }}
              >
                <Text
                  style={{ fontFamily: "DMSans_500Medium", fontSize: 13, color: "#334155" }}
                >
                  Total
                </Text>
                <Text
                  style={{
                    fontFamily: "DMSans_700Bold",
                    fontSize: 13,
                    color: splitTotal === 100 ? "#059669" : "#ef4444",
                  }}
                >
                  {splitTotal}%
                </Text>
              </View>

              {splitTotal !== 100 && (
                <Text style={{ fontFamily: "DMSans_400Regular", fontSize: 11, color: "#ef4444" }}>
                  Percentages must add up to 100%
                </Text>
              )}

              <Pressable
                onPress={saveSplit}
                disabled={splitTotal !== 100 || !splitDirty}
                style={({ pressed }) => [
                  styles.primaryButton,
                  (splitTotal !== 100 || !splitDirty) && styles.disabledButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={{ fontFamily: "DMSans_600SemiBold", color: "#fff", fontSize: 13 }}
                >
                  Save Split
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Log out */}
        <View
          style={{
            backgroundColor: "#fff",
            borderRadius: 16,
            borderWidth: 1,
            borderColor: "#e2e8f0",
            padding: 18,
          }}
        >
          <Text
            style={{
              fontSize: 15,
              fontWeight: "800",
              color: "#0f172a",
              marginBottom: 16,
            }}
          >
            Account
          </Text>
          <Text style={{ fontSize: 13, color: "#64748b", marginBottom: 16 }}>
            Log out of your financial hub.
          </Text>
          <TouchableOpacity
            onPress={handleLogout}
            disabled={loggingOut}
            style={[
              styles.dangerButton,
              loggingOut && styles.disabledButton,
            ]}
          >
            {loggingOut ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <LogOut size={16} color="#fff" />
                <Text style={{ color: "#fff", fontSize: 13, fontWeight: "600" }}>
                  Log out
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
      <BottomSheet
        visible={avatarPickerVisible}
        onClose={() => setAvatarPickerVisible(false)}
      >
        <View style={styles.avatarPicker}>
          <Text style={styles.avatarPickerTitle}>Update profile photo</Text>
          <Text style={styles.avatarPickerSubtitle}>
            Choose where you would like to get your photo.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setAvatarPickerVisible(false);
              void pickAvatar("camera");
            }}
            style={styles.avatarPickerOption}
          >
            <View style={styles.avatarPickerIcon}>
              <Camera size={19} color={colors.primary} />
            </View>
            <View style={styles.avatarPickerOptionText}>
              <Text style={styles.avatarPickerOptionTitle}>Take a photo</Text>
              <Text style={styles.avatarPickerOptionSubtitle}>
                Use your camera
              </Text>
            </View>
            <ArrowRight size={17} color={colors.muted2} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setAvatarPickerVisible(false);
              void pickAvatar("library");
            }}
            style={styles.avatarPickerOption}
          >
            <View style={styles.avatarPickerIcon}>
              <Images size={19} color={colors.primary} />
            </View>
            <View style={styles.avatarPickerOptionText}>
              <Text style={styles.avatarPickerOptionTitle}>Choose from library</Text>
              <Text style={styles.avatarPickerOptionSubtitle}>
                Select an existing photo
              </Text>
            </View>
            <ArrowRight size={17} color={colors.muted2} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setAvatarPickerVisible(false)}
            style={styles.avatarPickerCancel}
          >
            <Text style={styles.avatarPickerCancelText}>Cancel</Text>
          </Pressable>
        </View>
      </BottomSheet>
    </View>
  );
};

export default Page;

const styles = StyleSheet.create({
  avatarPicker: { gap: spacing.md, paddingBottom: spacing.sm },
  avatarPickerTitle: {
    fontFamily: typography.fontFamilyBold,
    fontSize: 19,
    color: colors.text,
  },
  avatarPickerSubtitle: {
    fontFamily: typography.fontFamily,
    fontSize: 13,
    color: colors.muted,
    marginBottom: spacing.xs,
  },
  avatarPickerOption: {
    minHeight: 66,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.surface,
  },
  avatarPickerIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  avatarPickerOptionText: { flex: 1, gap: 2 },
  avatarPickerOptionTitle: {
    fontFamily: typography.fontFamilySemibold,
    fontSize: 14,
    color: colors.text,
  },
  avatarPickerOptionSubtitle: {
    fontFamily: typography.fontFamily,
    fontSize: 12,
    color: colors.muted,
  },
  avatarPickerCancel: {
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: "#f1f5f9",
  },
  avatarPickerCancelText: {
    fontFamily: typography.fontFamilySemibold,
    fontSize: 14,
    color: colors.textSecondary,
  },
  accountNumberWrap: { alignItems: "center", gap: 5, marginTop: 12 },
  accountNumberButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    backgroundColor: "#f8fafc",
  },
  kycProfileLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    padding: 8,
  },
  kycProfileLinkText: {
    fontFamily: "DMSans_600SemiBold",
    color: "#4f46e5",
    fontSize: 12,
  },
  avatarAction: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#4f46e5",
    borderWidth: 2,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  screenContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 100,
    gap: 16,
  },
  primaryButton: {
    minHeight: 44,
    borderRadius: 14,
    paddingHorizontal: 16,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#4f46e5",
    shadowColor: "#4f46e5",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 5,
    elevation: 2,
  },
  disabledButton: {
    backgroundColor: "#cbd5e1",
    shadowOpacity: 0,
    elevation: 0,
  },
  dangerButton: {
    minHeight: 44,
    borderRadius: 14,
    paddingHorizontal: 16,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#e11d48",
  },
  pressed: { opacity: 0.75 },
});
