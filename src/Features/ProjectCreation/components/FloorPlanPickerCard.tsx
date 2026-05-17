import { StyleSheet, Text, View } from "react-native";

import { AppCard } from "@/UI/components/AppCard";
import { PrimaryButton } from "@/UI/components/PrimaryButton";
import { theme } from "@/Core/Theme/theme";
import type { FloorPlanAsset } from "@/Models/domain";

interface FloorPlanPickerCardProps {
  asset?: FloorPlanAsset;
  onPickFromPhotos: () => void;
  onPickFromFiles: () => void;
  onCapture: () => void;
}

export const FloorPlanPickerCard = ({
  asset,
  onPickFromPhotos,
  onPickFromFiles,
  onCapture,
}: FloorPlanPickerCardProps) => (
  <AppCard
    title="Reference Inputs"
    subtitle="Upload a room photo, floor plan, PDF, hand sketch, or captured reference to drive the concept workflow."
  >
    {asset ? (
      <View style={styles.assetMeta}>
        <Text style={styles.assetName}>{asset.fileName}</Text>
        <Text style={styles.assetInfo}>{asset.mimeType}</Text>
      </View>
    ) : (
      <Text style={styles.placeholder}>
        No reference input attached yet. You can still create the project and develop the concept manually.
      </Text>
    )}
    <View style={styles.actions}>
      <PrimaryButton label="Photos" onPress={onPickFromPhotos} tone="secondary" />
      <PrimaryButton label="Files" onPress={onPickFromFiles} tone="secondary" />
      <PrimaryButton label="Camera" onPress={onCapture} tone="ghost" />
    </View>
  </AppCard>
);

const styles = StyleSheet.create({
  assetMeta: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    gap: 4,
  },
  assetName: {
    color: theme.colors.text,
    fontWeight: "600",
  },
  assetInfo: {
    color: theme.colors.textMuted,
    fontSize: 13,
  },
  placeholder: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  actions: {
    flexDirection: "row",
    gap: theme.spacing.sm,
    flexWrap: "wrap",
  },
});
