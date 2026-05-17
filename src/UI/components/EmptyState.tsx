import { StyleSheet, Text, View } from "react-native";

import { theme } from "@/Core/Theme/theme";

export const EmptyState = ({
  title,
  message,
}: {
  title: string;
  message: string;
}) => (
  <View style={styles.container}>
    <Text style={styles.title}>{title}</Text>
    <Text style={styles.message}>{message}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.xl,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: theme.colors.cardBorder,
    backgroundColor: "rgba(255,255,255,0.7)",
    gap: theme.spacing.sm,
  },
  title: {
    color: theme.colors.text,
    fontFamily: theme.typography.headingFamily,
    fontSize: 22,
  },
  message: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
});
