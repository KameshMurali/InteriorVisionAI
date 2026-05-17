import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppCard } from "@/UI/components/AppCard";
import { theme } from "@/Core/Theme/theme";
import type { FurnitureDefinition } from "@/Models/domain";

export const LibraryCard = ({
  item,
  onPress,
}: {
  item: FurnitureDefinition;
  onPress?: () => void;
}) => (
  <Pressable onPress={onPress} disabled={!onPress}>
    <AppCard title={item.name} subtitle={item.tags.join(" · ")}>
      <View style={styles.swatchRow}>
        <View style={[styles.swatch, { backgroundColor: item.defaultColor }]} />
        <Text style={styles.meta}>{item.category.replace("_", " ")}</Text>
        <Text style={styles.meta}>
          {item.size.width}m × {item.size.depth}m
        </Text>
      </View>
    </AppCard>
  </Pressable>
);

const styles = StyleSheet.create({
  swatchRow: {
    flexDirection: "row",
    gap: theme.spacing.sm,
    alignItems: "center",
    flexWrap: "wrap",
  },
  swatch: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  meta: {
    color: theme.colors.textMuted,
    fontSize: 13,
  },
});
