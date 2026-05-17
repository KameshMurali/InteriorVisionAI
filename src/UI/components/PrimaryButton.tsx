import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { theme } from "@/Core/Theme/theme";

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  tone?: "primary" | "secondary" | "ghost" | "danger";
  compact?: boolean;
}

export const PrimaryButton = ({
  label,
  onPress,
  loading = false,
  disabled = false,
  tone = "primary",
  compact = false,
}: PrimaryButtonProps) => (
  <Pressable
    disabled={disabled || loading}
    onPress={onPress}
    style={({ pressed }) => [
      styles.base,
      compact && styles.compact,
      toneStyles[tone],
      (disabled || loading) && styles.disabled,
      pressed && !disabled && !loading && styles.pressed,
    ]}
  >
    {loading ? (
      <ActivityIndicator color={tone === "primary" ? theme.colors.white : theme.colors.text} />
    ) : (
      <Text style={[styles.label, labelStyles[tone]]}>{label}</Text>
    )}
  </Pressable>
);

const styles = StyleSheet.create({
  base: {
    minHeight: 54,
    borderRadius: theme.radii.pill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: theme.spacing.lg,
    borderWidth: 1,
  },
  compact: {
    minHeight: 42,
    paddingHorizontal: theme.spacing.md,
  },
  label: {
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
});

const toneStyles = StyleSheet.create({
  primary: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  secondary: {
    backgroundColor: theme.colors.accentSurface,
    borderColor: theme.colors.cardBorderStrong,
  },
  ghost: {
    backgroundColor: "rgba(255,255,255,0.72)",
    borderColor: theme.colors.cardBorder,
  },
  danger: {
    backgroundColor: "#F7E8E5",
    borderColor: "#D8ABA5",
  },
});

const labelStyles = StyleSheet.create({
  primary: {
    color: theme.colors.white,
  },
  secondary: {
    color: theme.colors.accentDeep,
  },
  ghost: {
    color: theme.colors.text,
  },
  danger: {
    color: theme.colors.danger,
  },
});
