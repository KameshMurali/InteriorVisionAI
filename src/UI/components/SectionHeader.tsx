import { StyleSheet, Text, View } from "react-native";

import { theme } from "@/Core/Theme/theme";

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
}

export const SectionHeader = ({ title, subtitle, eyebrow }: SectionHeaderProps) => (
  <View style={styles.container}>
    {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
    <Text style={styles.title}>{title}</Text>
    {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  eyebrow: {
    color: theme.colors.accentDeep,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  title: {
    color: theme.colors.text,
    fontFamily: theme.typography.headingFamily,
    fontSize: 32,
    lineHeight: 38,
  },
  subtitle: {
    color: theme.colors.textMuted,
    fontSize: 15,
    lineHeight: 24,
  },
});
