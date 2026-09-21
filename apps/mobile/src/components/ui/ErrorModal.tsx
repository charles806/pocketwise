import { View, Text, Modal } from "react-native";
import { AlertTriangle } from "lucide-react-native";
import { SlideUpContainer } from "@/components/SlideUpContainer";
import { Button } from "@/components/ui/Button";
import { colors, typography } from "@/constants/theme";

interface ErrorModalProps {
  visible: boolean;
  title: string;
  message: string;
  onRetry?: () => void;
  onClose?: () => void;
  retryLabel?: string;
  closeLabel?: string;
}

export function ErrorModal({
  visible,
  title,
  message,
  onRetry,
  onClose,
  retryLabel = "Try Again",
  closeLabel = "Contact Support",
}: ErrorModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: colors.overlay,
          justifyContent: "flex-end",
        }}
      >
        <SlideUpContainer>
          <View
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
            }}
          >
            <View style={{ padding: 24, paddingBottom: 8 }}>
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 18,
                  backgroundColor: colors.dangerLight,
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 16,
                }}
              >
                <AlertTriangle size={24} color={colors.danger} />
              </View>
              <Text
                style={{
                  fontSize: 17,
                  fontWeight: "800",
                  color: colors.text,
                  fontFamily: typography.fontFamilyBold,
                }}
              >
                {title}
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  color: colors.textSecondary,
                  marginTop: 6,
                  lineHeight: 19,
                  fontFamily: typography.fontFamily,
                }}
              >
                {message}
              </Text>
            </View>

            <View style={{ padding: 24, gap: 10 }}>
              {onRetry ? (
                <Button title={retryLabel} onPress={onRetry} />
              ) : null}
              {onClose ? (
                <Button title={closeLabel} onPress={onClose} variant="ghost" />
              ) : null}
            </View>
          </View>
        </SlideUpContainer>
      </View>
    </Modal>
  );
}