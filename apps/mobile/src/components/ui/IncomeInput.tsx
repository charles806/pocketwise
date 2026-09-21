import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
  Dimensions,
  Modal,
} from "react-native";
import { Minus, Plus } from "lucide-react-native";
import { colors, typography } from "@/constants/theme";

interface IncomeInputProps {
  visible: boolean;
  value: number;
  onChange: (val: number) => void;
  onDone: () => void;
}

function formatIncome(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}k`;
  return `₦${n.toLocaleString("en-NG")}`;
}

const STEPS = [0, 100_000, 200_000, 300_000, 400_000, 500_000, 750_000, 1_000_000, 1_500_000, 2_000_000, 2_500_000];

export function IncomeInput({
  visible,
  value,
  onChange,
  onDone,
}: IncomeInputProps) {
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(200));

  useEffect(() => {
    if (visible) {
      opacity.setValue(0);
      translateY.setValue(200);
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          tension: 80,
          friction: 12,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const stepIdx = STEPS.indexOf(value);
  const canDown = stepIdx > 0;
  const canUp = stepIdx < STEPS.length - 1;

  const bump = (dir: 1 | -1) => {
    const idx = STEPS.indexOf(value);
    const next = idx + dir;
    if (next >= 0 && next < STEPS.length) onChange(STEPS[next]);
  };

  if (!visible) return null;

  return (
    <Modal transparent statusBarTranslucent visible={visible}>
      <View style={styles.overlay}>
        <Animated.View style={[styles.backdrop, { opacity }]} />
        <Pressable style={styles.backdropPress} onPress={onDone} />
        <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
          <View style={styles.handle} />
          <Text style={styles.title}>Monthly Income</Text>

          <View style={styles.display}>
            <Pressable
              style={[styles.arrowBtn, !canDown && styles.arrowBtnDisabled]}
              disabled={!canDown}
              onPress={() => bump(-1)}
            >
              <Minus size={20} color={canDown ? "#4f46e5" : "#cbd5e1"} />
            </Pressable>

            <Text style={styles.amount}>{formatIncome(value)}</Text>

            <Pressable
              style={[styles.arrowBtn, !canUp && styles.arrowBtnDisabled]}
              disabled={!canUp}
              onPress={() => bump(1)}
            >
              <Plus size={20} color={canUp ? "#4f46e5" : "#cbd5e1"} />
            </Pressable>
          </View>

          <View style={styles.dots}>
            {STEPS.map((s, i) => (
              <View
                key={s}
                style={[styles.dot, i === stepIdx && styles.dotActive]}
              />
            ))}
          </View>

          <Text style={styles.hint}>Drag the slider or tap +/-</Text>

          <Pressable style={styles.doneBtn} onPress={onDone}>
            <Text style={styles.doneBtnText}>Done</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  backdropPress: { ...StyleSheet.absoluteFill },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 8,
    paddingHorizontal: 24,
    paddingBottom: 32,
    alignItems: "center",
  },
  handle: {
    width: 48,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#e2e8f0",
    alignSelf: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0f172a",
    fontFamily: "PlusJakartaSans_700Bold",
    marginBottom: 24,
  },
  display: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
    marginBottom: 20,
  },
  arrowBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "#4f46e5",
    backgroundColor: "#eef2ff",
    justifyContent: "center",
    alignItems: "center",
  },
  arrowBtnDisabled: {
    borderColor: "#e2e8f0",
    backgroundColor: "#f8f7fb",
  },
  amount: {
    fontSize: 36,
    fontWeight: "800",
    color: "#0f172a",
    fontFamily: "PlusJakartaSans_800ExtraBold",
    minWidth: 140,
    textAlign: "center",
  },
  dots: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#e2e8f0",
  },
  dotActive: { backgroundColor: "#4f46e5", width: 18 },
  hint: {
    fontSize: 12,
    color: "#94a3b8",
    fontFamily: typography.fontFamilyMedium,
    fontWeight: "500",
    marginBottom: 20,
  },
  doneBtn: {
    backgroundColor: "#4f46e5",
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 32,
    width: "100%",
    alignItems: "center",
  },
  doneBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
    fontFamily: typography.fontFamilyBold,
  },
});