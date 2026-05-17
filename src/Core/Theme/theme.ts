import { StyleSheet } from "react-native";

import { colors, radii, shadows, spacing, typography } from "@/Core/Theme/tokens";

export const theme = {
  colors,
  spacing,
  radii,
  shadows,
  typography,
};

export const sharedStyles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.background,
  },
  heroCard: {
    borderRadius: radii.xl,
    padding: spacing.xl,
    backgroundColor: colors.charcoal,
    ...shadows.hero,
  },
  sectionTitle: {
    color: colors.text,
    fontFamily: typography.headingFamily,
    fontSize: 30,
    lineHeight: 36,
  },
  body: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
});
