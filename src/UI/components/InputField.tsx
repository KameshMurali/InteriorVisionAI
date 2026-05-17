import type { ReactNode } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { theme } from "@/Core/Theme/theme";

interface InputFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: "default" | "email-address" | "numeric";
  secureTextEntry?: boolean;
  helperText?: string;
  rightSlot?: ReactNode;
  editable?: boolean;
}

export const InputField = ({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  keyboardType = "default",
  secureTextEntry = false,
  helperText,
  rightSlot,
  editable = true,
}: InputFieldProps) => (
  <View style={styles.container}>
    <View style={styles.labelRow}>
      <Text style={styles.label}>{label}</Text>
      {rightSlot}
    </View>
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={theme.colors.textMuted}
      multiline={multiline}
      keyboardType={keyboardType}
      secureTextEntry={secureTextEntry}
      editable={editable}
      style={[styles.input, multiline && styles.multiline]}
      autoCapitalize={keyboardType === "email-address" ? "none" : "sentences"}
    />
    {helperText ? <Text style={styles.helper}>{helperText}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    gap: theme.spacing.xs,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    color: theme.colors.text,
    fontWeight: "600",
    fontSize: 14,
    letterSpacing: 0.2,
  },
  input: {
    minHeight: 56,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    backgroundColor: "rgba(255,255,255,0.86)",
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    color: theme.colors.text,
    fontSize: 15,
    fontFamily: theme.typography.bodyFamily,
  },
  multiline: {
    minHeight: 120,
    textAlignVertical: "top",
  },
  helper: {
    color: theme.colors.textSoft,
    fontSize: 12,
    lineHeight: 18,
  },
});
