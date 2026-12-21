import { useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { colors, typography } from "@/constants/theme";
import { initialsOf } from "@/utils/format";

interface AvatarProps {
  uri?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  size?: number;
}

export function Avatar({ uri, firstName, lastName, size = 40 }: AvatarProps) {
  const [failedUri, setFailedUri] = useState<string | null>(null);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="User profile picture"
      style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
    >
      {uri && uri !== failedUri ? (
        <Image
          source={uri}
          recyclingKey={uri}
          contentFit="cover"
          // Interim type workaround: percentage sizing works here, but expo-image no longer accepts it in its style type. Type this properly later.
          style={styles.image as any}
          onError={() => setFailedUri(uri)}
        />
      ) : (
        <Text numberOfLines={1} style={styles.initial}>{initialsOf(firstName, lastName)}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    overflow: "hidden",
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  image: { width: "100%", height: "100%", backgroundColor: "#f3f4f6" },
  initial: { color: colors.surface, fontFamily: typography.fontFamilySemibold, fontSize: 14 },
});
