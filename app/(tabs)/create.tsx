import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { AppCard } from "@/UI/components/AppCard";
import { AppScreen } from "@/UI/components/AppScreen";
import { InputField } from "@/UI/components/InputField";
import { PrimaryButton } from "@/UI/components/PrimaryButton";
import { SectionHeader } from "@/UI/components/SectionHeader";
import { useIsMountedRef } from "@/Core/Hooks/useIsMountedRef";
import { theme } from "@/Core/Theme/theme";
import { FloorPlanPickerCard } from "@/Features/ProjectCreation/components/FloorPlanPickerCard";
import type { PropertyType, RoomType } from "@/Models/domain";
import {
  deliverableCatalog,
  getRenderWorkflowDefinition,
  getSuggestedDesignGoals,
  homeInteriorCapabilityCatalog,
  renderWorkflowCatalog,
} from "@/Resources/Assets/renderWorkflows";
import { stylePresets } from "@/Resources/Assets/stylePresets";
import { services } from "@/Services";
import { validateFloorPlanFile } from "@/Utilities/validation";
import { useCreateProjectViewModel } from "@/ViewModels/useCreateProjectViewModel";

const propertyTypes: PropertyType[] = ["villa", "apartment", "office", "commercial", "townhouse"];
const targetSpaces: RoomType[] = [
  "living_room",
  "master_bedroom",
  "bedroom",
  "kitchen",
  "dining",
  "bathroom",
  "office",
  "balcony",
  "custom",
];

const prettyLabel = (value: string) => value.replaceAll("_", " ");

export default function CreateTab() {
  const vm = useCreateProjectViewModel();
  const isMountedRef = useIsMountedRef();
  const [uploading, setUploading] = useState(false);

  const activeWorkflow = getRenderWorkflowDefinition(vm.form.workflow);

  const handleAsset = async (input: {
    uri: string;
    name: string;
    mimeType: string;
    sizeInBytes?: number;
    source: "gallery" | "camera" | "document" | "sketch";
  }) => {
    const validation = validateFloorPlanFile(input);
    if (!validation.valid) {
      Alert.alert("Unsupported upload", validation.error);
      return;
    }

    try {
      setUploading(true);
      const asset = await services.storageService.saveFloorPlanAsset(input);
      vm.setFloorPlan(asset);
    } catch (error) {
      Alert.alert("Upload failed", error instanceof Error ? error.message : "Please try again.");
    } finally {
      if (isMountedRef.current) {
        setUploading(false);
      }
    }
  };

  return (
    <AppScreen>
      <SectionHeader
        eyebrow="Render Lab"
        title="Create A Home Interior Workflow"
        subtitle="Set the room type, rendering mode, style direction, and deliverables before you move into the project workspace."
      />

      <AppCard
        title="What You’re Building"
        subtitle="A render-first interior project with reference inputs, style presets, concept outputs, and manual refinement tools."
        tone="hero"
      >
        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <Text style={styles.heroValue}>{renderWorkflowCatalog.length}</Text>
            <Text style={styles.heroLabel}>Render modes</Text>
          </View>
          <View style={styles.heroStat}>
            <Text style={styles.heroValue}>{homeInteriorCapabilityCatalog.length}</Text>
            <Text style={styles.heroLabel}>Home spaces</Text>
          </View>
          <View style={styles.heroStat}>
            <Text style={styles.heroValue}>{stylePresets.length}</Text>
            <Text style={styles.heroLabel}>Style presets</Text>
          </View>
        </View>
      </AppCard>

      <AppCard title="Choose A Render Workflow" subtitle="Each mode steers the brief, outputs, and suggested room types.">
        <View style={styles.selectionGrid}>
          {renderWorkflowCatalog.map((workflow) => {
            const active = vm.form.workflow === workflow.id;
            return (
              <Pressable
                key={workflow.id}
                onPress={() => vm.setWorkflow(workflow.id)}
                style={[styles.selectCard, active && styles.selectCardActive]}
              >
                <View style={[styles.swatch, { backgroundColor: workflow.accentColor }]} />
                <Text style={[styles.selectTitle, active && styles.selectTitleActive]}>{workflow.title}</Text>
                <Text style={[styles.selectBody, active && styles.selectBodyActive]}>
                  {workflow.description}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </AppCard>

      <AppCard title="Project Basics" subtitle="Name the concept, capture the brief, and set the property context.">
        <InputField
          label="Project Name"
          value={vm.form.projectName}
          onChangeText={vm.setProjectName}
          placeholder="Dubai Hills Family Villa"
        />
        <InputField
          label="Known Dimensions"
          value={vm.form.dimensionsNote}
          onChangeText={vm.setDimensionsNote}
          placeholder="Optional: 5-bedroom villa, 680 sqm"
        />
        <InputField
          label="Design Brief"
          value={vm.form.notes}
          onChangeText={vm.setNotes}
          placeholder="Quiet luxury living room, curved sofa, smoky oak, textured limestone, warm dusk lighting..."
          multiline
        />

        <View style={styles.chipRow}>
          {propertyTypes.map((type) => (
            <Pressable
              key={type}
              onPress={() => vm.setPropertyType(type)}
              style={[styles.chip, vm.form.propertyType === type && styles.chipActive]}
            >
              <Text style={[styles.chipLabel, vm.form.propertyType === type && styles.chipLabelActive]}>
                {prettyLabel(type)}
              </Text>
            </Pressable>
          ))}
        </View>
      </AppCard>

      <AppCard
        title="Target Space"
        subtitle={`Recommended for ${activeWorkflow.title.toLowerCase()}: ${activeWorkflow.suggestedRoomTypes.map(prettyLabel).join(", ")}.`}
      >
        <View style={styles.chipRow}>
          {targetSpaces.map((roomType) => (
            <Pressable
              key={roomType}
              onPress={() => vm.setTargetRoomType(roomType)}
              style={[styles.chip, vm.form.targetRoomType === roomType && styles.chipActive]}
            >
              <Text style={[styles.chipLabel, vm.form.targetRoomType === roomType && styles.chipLabelActive]}>
                {prettyLabel(roomType)}
              </Text>
            </Pressable>
          ))}
        </View>
      </AppCard>

      <AppCard title="Style Direction" subtitle="Choose the visual language that should guide the concept outputs.">
        <View style={styles.selectionGrid}>
          {stylePresets.map((preset) => {
            const active = vm.form.stylePresetId === preset.id;
            return (
              <Pressable
                key={preset.id}
                onPress={() => vm.setStylePresetId(preset.id)}
                style={[styles.selectCard, active && styles.selectCardActive]}
              >
                <View style={[styles.swatch, { backgroundColor: preset.accentColor }]} />
                <Text style={[styles.selectTitle, active && styles.selectTitleActive]}>{preset.name}</Text>
                <Text style={[styles.selectBody, active && styles.selectBodyActive]}>
                  {preset.description}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </AppCard>

      <AppCard title="Design Goals" subtitle="Toggle the outcomes this project should optimize for.">
        <View style={styles.chipRow}>
          {getSuggestedDesignGoals(vm.form.workflow).map((goal) => {
            const active = vm.form.designGoals.includes(goal);
            return (
              <Pressable
                key={goal}
                onPress={() => vm.toggleDesignGoal(goal)}
                style={[styles.goalChip, active && styles.goalChipActive]}
              >
                <Text style={[styles.goalChipLabel, active && styles.goalChipLabelActive]}>{goal}</Text>
              </Pressable>
            );
          })}
        </View>
      </AppCard>

      <AppCard title="Deliverables" subtitle="Choose the concept outputs you want ready inside the project workspace.">
        <View style={styles.chipRow}>
          {deliverableCatalog.map((deliverable) => {
            const active = vm.form.deliverables.includes(deliverable.id);
            return (
              <Pressable
                key={deliverable.id}
                onPress={() => vm.toggleDeliverable(deliverable.id)}
                style={[styles.goalChip, active && styles.goalChipActive]}
              >
                <Text style={[styles.goalChipLabel, active && styles.goalChipLabelActive]}>
                  {deliverable.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </AppCard>

      <FloorPlanPickerCard
        asset={vm.form.floorPlan}
        onPickFromPhotos={async () => {
          const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (!permission.granted) {
            Alert.alert("Permission needed", "Photo library access is required to import reference images.");
            return;
          }

          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 0.8,
          });

          if (!result.canceled) {
            const asset = result.assets[0];
            await handleAsset({
              uri: asset.uri,
              name: asset.fileName ?? "reference-image.jpg",
              mimeType: asset.mimeType ?? "image/jpeg",
              sizeInBytes: asset.fileSize,
              source: "gallery",
            });
          }
        }}
        onPickFromFiles={async () => {
          const result = await DocumentPicker.getDocumentAsync({
            type: ["image/jpeg", "image/png", "image/heic", "application/pdf"],
            copyToCacheDirectory: true,
          });

          if (!result.canceled) {
            const file = result.assets[0];
            await handleAsset({
              uri: file.uri,
              name: file.name,
              mimeType: file.mimeType ?? "application/pdf",
              sizeInBytes: file.size,
              source: "document",
            });
          }
        }}
        onCapture={async () => {
          const permission = await ImagePicker.requestCameraPermissionsAsync();
          if (!permission.granted) {
            Alert.alert("Permission needed", "Camera access is required to capture a room or floor plan.");
            return;
          }

          const result = await ImagePicker.launchCameraAsync({
            cameraType: ImagePicker.CameraType.back,
            quality: 0.8,
          });

          if (!result.canceled) {
            const asset = result.assets[0];
            await handleAsset({
              uri: asset.uri,
              name: asset.fileName ?? "captured-reference.jpg",
              mimeType: asset.mimeType ?? "image/jpeg",
              sizeInBytes: asset.fileSize,
              source: "camera",
            });
          }
        }}
      />

      <PrimaryButton
        label={uploading ? "Preparing Upload..." : "Create Render Workspace"}
        loading={vm.isSubmitting || uploading}
        onPress={async () => {
          try {
            if (!vm.form.projectName.trim()) {
              throw new Error("Please enter a project name before continuing.");
            }
            const project = await vm.createProject();
            router.push(`/project/${project.id}`);
          } catch (error) {
            Alert.alert("Project creation failed", error instanceof Error ? error.message : "Please try again.");
          }
        }}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  heroStats: {
    flexDirection: "row",
    gap: theme.spacing.sm,
  },
  heroStat: {
    flex: 1,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    backgroundColor: "rgba(255,255,255,0.08)",
    padding: theme.spacing.md,
    gap: 4,
  },
  heroValue: {
    color: theme.colors.white,
    fontFamily: theme.typography.headingFamily,
    fontSize: 28,
  },
  heroLabel: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },
  selectionGrid: {
    gap: theme.spacing.sm,
  },
  selectCard: {
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    backgroundColor: "rgba(255,255,255,0.84)",
    padding: theme.spacing.md,
    gap: 8,
  },
  selectCardActive: {
    borderColor: theme.colors.accent,
    backgroundColor: theme.colors.accentSurface,
  },
  swatch: {
    width: 48,
    height: 8,
    borderRadius: theme.radii.pill,
  },
  selectTitle: {
    color: theme.colors.text,
    fontFamily: theme.typography.headingFamily,
    fontSize: 19,
  },
  selectTitleActive: {
    color: theme.colors.accentDeep,
  },
  selectBody: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  selectBodyActive: {
    color: theme.colors.text,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    backgroundColor: "rgba(255,255,255,0.84)",
  },
  chipActive: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  chipLabel: {
    color: theme.colors.text,
    textTransform: "capitalize",
    fontWeight: "600",
  },
  chipLabelActive: {
    color: theme.colors.white,
  },
  goalChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    borderColor: theme.colors.cardBorderStrong,
    backgroundColor: "rgba(255,255,255,0.72)",
  },
  goalChipActive: {
    backgroundColor: theme.colors.accentSurface,
  },
  goalChipLabel: {
    color: theme.colors.accentDeep,
    fontWeight: "700",
    fontSize: 13,
  },
  goalChipLabelActive: {
    color: theme.colors.accentDeep,
  },
});
