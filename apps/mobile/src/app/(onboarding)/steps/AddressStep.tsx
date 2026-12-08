import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from "react-native";
import { ChevronDown, Check } from "lucide-react-native";
import { authApi, ApiError } from "@/services/api";
import { ErrorModal } from "@/components/ui/ErrorModal";
import { SlideUpContainer } from "@/components/SlideUpContainer";
import { StepHeader } from "./StepHeader";

const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue",
  "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT",
  "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi",
  "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo",
  "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
].sort();

const ADDRESS_STEP = 3;
const TOTAL_STEPS = 3;

export function AddressStep({ onComplete }: { onComplete: () => void }) {
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [statePickerVisible, setStatePickerVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const isValid =
    addressLine1.trim().length > 0 &&
    city.trim().length > 0 &&
    state.length > 0;

  const handleSubmit = async () => {
    if (!isValid) return;
    setSaving(true);
    try {
      await authApi.updateOnboardingAddress({
        addressLine1: addressLine1.trim(),
        addressLine2: addressLine2.trim() || undefined,
        city: city.trim(),
        state,
        postalCode: postalCode.trim() || undefined,
      });
      await authApi.completeOnboarding();
      onComplete();
    } catch (err) {
      setApiError(
        err instanceof ApiError && err.message
          ? err.message
          : "We couldn't save your address. Check your internet connection and try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = {
    backgroundColor: "#f8f7fb",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: "#0f172a",
  };

  const labelStyle = {
    fontSize: 12,
    fontWeight: "600" as const,
    color: "#334155",
    marginBottom: 6,
    marginLeft: 2,
  } as const;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#fff" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: 24, paddingBottom: 12 }}>
          <StepHeader
            step={ADDRESS_STEP}
            total={TOTAL_STEPS}
            title="Where do you live?"
            subtitle="We need this for identity verification before your first deposit."
          />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 24, gap: 14, paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View>
            <Text style={labelStyle}>Street address *</Text>
            <TextInput
              placeholder="123 Main Street"
              placeholderTextColor="#94a3b8"
              value={addressLine1}
              onChangeText={setAddressLine1}
              style={inputStyle}
            />
          </View>

          <View>
            <Text style={labelStyle}>Apartment / suite</Text>
            <TextInput
              placeholder="Apt 4B"
              placeholderTextColor="#94a3b8"
              value={addressLine2}
              onChangeText={setAddressLine2}
              style={inputStyle}
            />
          </View>

          <View>
            <Text style={labelStyle}>City *</Text>
            <TextInput
              placeholder="Lagos"
              placeholderTextColor="#94a3b8"
              value={city}
              onChangeText={setCity}
              style={inputStyle}
            />
          </View>

          <View>
            <Text style={labelStyle}>State *</Text>
            <TouchableOpacity
              onPress={() => setStatePickerVisible(true)}
              style={{
                backgroundColor: "#f8f7fb",
                borderWidth: 1.5,
                borderColor: "#e2e8f0",
                borderRadius: 14,
                paddingHorizontal: 16,
                paddingVertical: 14,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Text style={{ fontSize: 15, color: state ? "#0f172a" : "#94a3b8" }}>
                {state || "Select a state"}
              </Text>
              <ChevronDown size={18} color="#94a3b8" />
            </TouchableOpacity>
          </View>

          <View>
            <Text style={labelStyle}>Postal code</Text>
            <TextInput
              placeholder="100001"
              placeholderTextColor="#94a3b8"
              value={postalCode}
              onChangeText={setPostalCode}
              keyboardType="numeric"
              style={inputStyle}
            />
          </View>
        </ScrollView>
      </View>

      <View style={{ padding: 24, gap: 8 }}>
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={!isValid || saving}
          style={{
            backgroundColor: isValid ? "#4f46e5" : "#94a3b8",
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
            {saving ? "Saving..." : "Finish Setup →"}
          </Text>
        </TouchableOpacity>
        <Text style={{ fontSize: 11, color: "#94a3b8", textAlign: "center" }}>
          Saved addresses are used for KYC verification
        </Text>
      </View>

      <Modal
        visible={statePickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setStatePickerVisible(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.4)",
            justifyContent: "flex-end",
          }}
        >
          <SlideUpContainer>
            <View
              style={{
                backgroundColor: "#fff",
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
                maxHeight: "60%",
              }}
            >
              <View
                style={{
                  padding: 24,
                  paddingBottom: 12,
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Text style={{ fontSize: 17, fontWeight: "800", color: "#0f172a" }}>
                  Select your state
                </Text>
                <TouchableOpacity
                  onPress={() => setStatePickerVisible(false)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: "#f1f5f9",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ fontSize: 16, color: "#64748b" }}>×</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                style={{ paddingHorizontal: 24 }}
                contentContainerStyle={{ paddingBottom: 24 }}
              >
                {NIGERIAN_STATES.map((s) => {
                  const isSelected = state === s;
                  return (
                    <TouchableOpacity
                      key={s}
                      onPress={() => {
                        setState(s);
                        setStatePickerVisible(false);
                      }}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        paddingVertical: 14,
                        paddingHorizontal: 4,
                        borderBottomWidth: 1,
                        borderBottomColor: "#f1f5f9",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 15,
                          fontWeight: isSelected ? "700" : "500",
                          color: isSelected ? "#4f46e5" : "#0f172a",
                        }}
                      >
                        {s}
                      </Text>
                      {isSelected && <Check size={18} color="#4f46e5" />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </SlideUpContainer>
        </View>
      </Modal>

      <ErrorModal
        visible={!!apiError}
        title="Couldn't save your address"
        message={apiError ?? ""}
        onRetry={() => {
          setApiError(null);
          handleSubmit();
        }}
        onClose={() => {}}
      />
    </KeyboardAvoidingView>
  );
}

export default AddressStep;