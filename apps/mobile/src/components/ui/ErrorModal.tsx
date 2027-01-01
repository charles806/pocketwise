import { Modal, StyleSheet, Text, View } from "react-native";
import { AlertTriangle } from "lucide-react-native";
import { SlideUpContainer } from "@/components/SlideUpContainer";
import { Button } from "@/components/ui/Button";
import { colors, radius, spacing, typography } from "@/constants/theme";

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
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <SlideUpContainer>
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <View style={styles.content}>
              <View style={styles.icon}>
                <AlertTriangle size={24} color={colors.danger} />
              </View>
              <Text style={styles.title} maxFontSizeMultiplier={1.2}>
                {title}
              </Text>
              <Text style={styles.message} maxFontSizeMultiplier={1.2}>
                {message}
              </Text>
            </View>

            <View style={styles.actions}>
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

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingBottom: spacing.xl,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: "center",
    marginTop: spacing.md,
  },
  content: {
    alignItems: "center",
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xl,
    gap: spacing.sm,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: radius.lg,
    backgroundColor: colors.dangerLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: 18,
    color: colors.text,
    fontFamily: typography.fontFamilyBold,
    textAlign: "center",
    lineHeight: 24,
  },
  message: {
    maxWidth: 360,
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    lineHeight: 21,
    fontFamily: typography.fontFamily,
    textAlign: "center",
  },
  actions: {
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xl,
    gap: spacing.sm,
  },
});