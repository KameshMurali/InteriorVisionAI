import type { PropsWithChildren, ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { theme } from "@/Core/Theme/theme";

interface AppCardProps extends PropsWithChildren {
  title?: string;
  subtitle?: string;
  rightSlot?: ReactNode;
  tone?: "default" | "hero" | "soft";
}

export const AppCard = ({
  title,
  subtitle,
  rightSlot,
  children,
  tone = "default",
}: AppCardProps) => (
  <View style={[styles.card, toneStyles[tone]]}>
    <View style={[styles.chromeBar, chromeStyles[tone]]} />
    {(title || subtitle || rightSlot) && (
      <View style={styles.header}>
        <View style={styles.textBlock}>
          {title ? <Text style={[styles.title, tone === "hero" && styles.heroTitle]}>{title}</Text> : null}
          {subtitle ? (
            <Text style={[styles.subtitle, tone === "hero" && styles.heroSubtitle]}>{subtitle}</Text>
          ) : null}
        </View>
        {rightSlot}
      </View>
    )}
    {children}
  </View>
);

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    ...theme.shadows.card,
  },
  chromeBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: theme.spacing.md,
  },
  textBlock: {
    flex: 1,
    gap: 4,
  },
  title: {
    color: theme.colors.text,
    fontSize: 22,
    fontFamily: theme.typography.headingFamily,
  },
  heroTitle: {
    color: theme.colors.white,
  },
  subtitle: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  heroSubtitle: {
    color: "rgba(255,255,255,0.72)",
  },
});

const toneStyles = StyleSheet.create({
  default: {
    backgroundColor: theme.colors.surface,
  },
  hero: {
    backgroundColor: theme.colors.charcoal,
    borderColor: "#3C3025",
    ...theme.shadows.hero,
  },
  soft: {
    backgroundColor: theme.colors.surfaceSoft,
    borderColor: theme.colors.cardBorder,
  },
});

const chromeStyles = StyleSheet.create({
  default: {
    backgroundColor: theme.colors.accent,
  },
  hero: {
    backgroundColor: "#D3B18B",
  },
  soft: {
    backgroundColor: theme.colors.cardBorderStrong,
  },
});
