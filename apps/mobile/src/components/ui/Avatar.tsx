import React from "react";
import { View, Text, StyleSheet, type ImageStyle } from "react-native";
import { Image } from "expo-image";
import { typography } from "@/constants/theme";
import { initialsOf } from "@/utils/format";

interface AvatarProps {
  uri?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  size?: number;
}

export function Avatar({ uri, firstName, lastName, size = 40 }: AvatarProps) {
  const init = initialsOf(firstName, lastName);
  if (uri) {
    return (
      <Image
        source={uri}
        style={[
          styles.image,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
        contentFit="cover"
        transition={200}
      />
    );
  }
  return (
    <View
      style={[
        styles.fallback,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      <Text style={[styles.init, { fontSize: size * 0.38 }]}>{init}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: { backgroundColor: "#e2e8f0" },
  fallback: {
    backgroundColor: "#eef2ff",
    justifyContent: "center",
    alignItems: "center",
  },
  init: {
    color: "#4f46e5",
    fontWeight: "800",
    fontFamily: "PlusJakartaSans_800ExtraBold",
  },
});