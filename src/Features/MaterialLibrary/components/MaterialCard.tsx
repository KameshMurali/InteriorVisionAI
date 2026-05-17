import { StyleSheet, Text, View } from "react-native";

import { AppCard } from "@/UI/components/AppCard";
import { theme } from "@/Core/Theme/theme";
import type { MaterialDefinition } from "@/Models/domain";

export const MaterialCard = ({ item }: { item: MaterialDefinition }) => (
  <AppCard title={item.name} subtitle={`${item.category} · ${item.finish}`}>
    <View style={styles.row}>
      <View style={[styles.preview, { backgroundColor: item.previewColor }]} />
      <Text style={styles.properties}>
        {Object.entries(item.properties)
          .map(([key, value]) => `${key}: ${value}`)
          .join(" · ")}
      </Text>
    </View>
  </AppCard>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: theme.spacing.md,
    alignItems: "center",
  },
  preview: {
    width: 44,
    height: 44,
    borderRadius: theme.radii.md,
  },
  properties: {
    flex: 1,
    color: theme.colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
});
