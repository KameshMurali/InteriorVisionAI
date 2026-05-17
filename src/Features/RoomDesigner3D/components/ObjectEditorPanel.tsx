import { StyleSheet, Text, View } from "react-native";

import { AppCard } from "@/UI/components/AppCard";
import { InputField } from "@/UI/components/InputField";
import { PrimaryButton } from "@/UI/components/PrimaryButton";
import { theme } from "@/Core/Theme/theme";
import type { RoomObject } from "@/Models/domain";

interface ObjectEditorPanelProps {
  object?: RoomObject;
  onChange: (patch: Partial<RoomObject>) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

const nudge = (value: number, delta: number) => Number((value + delta).toFixed(2));

export const ObjectEditorPanel = ({
  object,
  onChange,
  onDuplicate,
  onDelete,
}: ObjectEditorPanelProps) => {
  if (!object) {
    return (
      <AppCard title="Object Edit Panel" subtitle="Select a placed item in the room to edit it.">
        <Text style={styles.emptyText}>Move, rotate, scale, duplicate, rename, and lock furniture here.</Text>
      </AppCard>
    );
  }

  return (
    <AppCard title="Object Edit Panel" subtitle={`${object.category.replace("_", " ")} · ${object.name}`}>
      <InputField label="Object Name" value={object.name} onChangeText={(value) => onChange({ name: value })} />

      <View style={styles.row}>
        <PrimaryButton
          label={`Rotate ${Math.round((object.rotation.y * 180) / Math.PI)}°`}
          onPress={() => onChange({ rotation: { ...object.rotation, y: object.rotation.y + Math.PI / 8 } })}
          tone="secondary"
          compact
        />
        <PrimaryButton
          label={`Scale ${object.scale.x.toFixed(1)}x`}
          onPress={() =>
            onChange({
              scale: {
                x: nudge(object.scale.x, 0.1),
                y: nudge(object.scale.y, 0.1),
                z: nudge(object.scale.z, 0.1),
              },
            })
          }
          tone="secondary"
          compact
        />
      </View>

      <View style={styles.row}>
        <PrimaryButton
          label="Move +X"
          onPress={() => onChange({ position: { ...object.position, x: nudge(object.position.x, 0.2) } })}
          tone="ghost"
          compact
        />
        <PrimaryButton
          label="Move -Z"
          onPress={() => onChange({ position: { ...object.position, z: nudge(object.position.z, -0.2) } })}
          tone="ghost"
          compact
        />
      </View>

      <View style={styles.row}>
        <PrimaryButton
          label={object.locked ? "Unlock" : "Lock"}
          onPress={() => onChange({ locked: !object.locked })}
          tone="secondary"
          compact
        />
        <PrimaryButton label="Duplicate" onPress={onDuplicate} tone="ghost" compact />
        <PrimaryButton label="Delete" onPress={onDelete} tone="danger" compact />
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: theme.spacing.sm,
    flexWrap: "wrap",
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
});
