import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Lock, Eye, EyeOff, CheckCircle } from "lucide-react-native";
import { useAuth } from "@/context/AuthContext";
import { authApi, ApiError } from "@/services/api";
import { ErrorModal } from "@/components/ui/ErrorModal";
import { StepHeader } from "./StepHeader";

const WEAK_PINS = new Set([
  "0000", "1111", "2222", "3333", "4444", "5555", "6666", "7777", "8888", "9999",
  "1234", "2345", "3456", "4567", "5678", "6789",
  "4321", "5432", "6543", "7654", "8765", "9876",
]);

const PIN_STEP = 1;
const TOTAL_STEPS = 3;

export function PinStep({ onComplete }: { onComplete: () => void }) {
  const { refreshSession } = useAuth();
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [apiError, setApiError] = useState<string | null>(null);

  const isReady = pin.length === 4 && confirmPin.length === 4 && pin === confirmPin;

  const handleSubmit = async () => {
    setError("");

    if (pin.length !== 4) {
      setError("PIN must be exactly 4 digits");
      return;
    }
    if (WEAK_PINS.has(pin)) {
      setError("PIN too simple, choose something stronger");
      setPin("");
      setConfirmPin("");
      return;
    }
    if (pin !== confirmPin) {
      setError("PINs do not match");
      setConfirmPin("");
      return;
    }

    setSaving(true);
    try {
      await authApi.setupPin(pin, confirmPin);
      await refreshSession();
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
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#fff" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1, paddingHorizontal: 24, paddingBottom: 24 }}>
        <StepHeader
          step={PIN_STEP}
          total={TOTAL_STEPS}
          title="Set Your Transfer PIN"
          subtitle="This PIN secures every transfer. You'll need it to send money."
        />

        <View style={{ flex: 1, gap: 16 }}>
          <View style={{ width: 48, height: 48, borderRadius: 18, backgroundColor: "#eef2ff", alignItems: "center", justifyContent: "center", marginTop: 8 }}>
            <Lock size={22} color="#4f46e5" />
          </View>

          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: "#334155" }}>
              Enter PIN
            </Text>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "#f8f7fb",
                borderWidth: 1.5,
                borderColor: "#e2e8f0",
                borderRadius: 14,
                paddingHorizontal: 16,
              }}
            >
              <TextInput
                style={{
                  flex: 1,
                  paddingVertical: 14,
                  fontSize: 20,
                  color: "#0f172a",
                  textAlign: "center",
                  letterSpacing: 8,
                  fontWeight: "700",
                }}
                value={pin}
                onChangeText={(t) => {
                  const cleaned = t.replace(/\D/g, "");
                  setPin(cleaned);
                  if (cleaned.length === 4) Keyboard.dismiss();
                }}
                secureTextEntry={!showPin}
                keyboardType="number-pad"
                maxLength={4}
                placeholder="••••"
                placeholderTextColor="#94a3b8"
                autoFocus
              />
              <TouchableOpacity onPress={() => setShowPin(!showPin)} style={{ padding: 4 }}>
                {showPin ? (
                  <EyeOff size={20} color="#94a3b8" />
                ) : (
                  <Eye size={20} color="#94a3b8" />
                )}
              </TouchableOpacity>
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: "#334155" }}>
              Confirm PIN
            </Text>
            <TextInput
              style={{
                backgroundColor: "#f8f7fb",
                borderWidth: 1.5,
                borderColor: "#e2e8f0",
                borderRadius: 14,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 20,
                color: "#0f172a",
                textAlign: "center",
                letterSpacing: 8,
                fontWeight: "700",
              }}
              value={confirmPin}
              onChangeText={(t) => {
                  const cleaned = t.replace(/\D/g, "");
                  setConfirmPin(cleaned);
                  if (cleaned.length === 4) Keyboard.dismiss();
                }}
              secureTextEntry={!showPin}
              keyboardType="number-pad"
              maxLength={4}
              placeholder="••••"
              placeholderTextColor="#94a3b8"
            />
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <CheckCircle
              size={14}
              color={isReady ? "#059669" : "#cbd5e1"}
            />
            <Text style={{ fontSize: 11, color: "#64748b" }}>
              PINs must match and be exactly 4 digits
            </Text>
          </View>

          {error ? (
            <View
              style={{
                backgroundColor: "#fef2f2",
                borderWidth: 1,
                borderColor: "#fecaca",
                borderRadius: 14,
                padding: 12,
              }}
            >
              <Text style={{ fontSize: 13, color: "#b91c1c" }}>{error}</Text>
            </View>
          ) : null}
        </View>

        <View style={{ gap: 8 }}>
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={!isReady || saving}
            style={{
              backgroundColor: isReady ? "#4f46e5" : "#94a3b8",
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
              {saving ? "Setting PIN..." : "Set PIN →"}
            </Text>
          </TouchableOpacity>
          <Text style={{ fontSize: 11, color: "#94a3b8", textAlign: "center" }}>
            You won&apos;t be able to send money without a transfer PIN
          </Text>
        </View>
      </View>

      <ErrorModal
        visible={!!apiError}
        title="Couldn't set up your PIN"
        message={apiError ?? ""}
        onRetry={() => {
          setApiError(null);
          handleSubmit();
        }}
        onClose={() => {}}
      />
      </View>
    </KeyboardAvoidingView>
  );
}

export default PinStep;