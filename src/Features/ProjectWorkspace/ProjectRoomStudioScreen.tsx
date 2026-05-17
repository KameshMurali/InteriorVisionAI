import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useMemo, useState, type ComponentProps, type ReactNode } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { theme } from "@/Core/Theme/theme";
import { RoomViewportChrome } from "@/Features/RoomDesigner3D/components/RoomViewportChrome";
import type { DesignPresetId, MaterialDefinition, RoomObject } from "@/Models/domain";
import { stylePresets } from "@/Resources/Assets/stylePresets";
import { furnitureCatalog } from "@/Resources/SampleModels/furnitureCatalog";
import { materialCatalog } from "@/Resources/Textures/materialCatalog";
import { services } from "@/Services";
import { InputField } from "@/UI/components/InputField";
import { PrimaryButton } from "@/UI/components/PrimaryButton";
import { useProjectEditorViewModel } from "@/ViewModels/useProjectEditorViewModel";

type IconName = ComponentProps<typeof Ionicons>["name"];
type RoomTool = "orbit" | "furnish" | "paint" | "objects" | "export";
type MaterialTarget = "walls" | "floor" | "ceiling" | "object";

const roomToolMeta: Record<RoomTool, { label: string; icon: IconName; hint: string }> = {
  orbit: {
    label: "Camera",
    icon: "scan-outline",
    hint: "Orbit, zoom, and switch between walkthrough and overview.",
  },
  furnish: {
    label: "Furnish",
    icon: "cube-outline",
    hint: "Place room-specific placeholder furniture and fixtures.",
  },
  paint: {
    label: "Paint",
    icon: "color-palette-outline",
    hint: "Apply presets, materials, and concept colors to the room.",
  },
  objects: {
    label: "Objects",
    icon: "layers-outline",
    hint: "Select placed objects and tune transform, scale, and lock state.",
  },
  export: {
    label: "Export",
    icon: "download-outline",
    hint: "Generate a lightweight handoff without leaving the studio.",
  },
};

const colorSwatches = [
  "#F7F2EB",
  "#FFF9F2",
  "#D6D0C7",
  "#E7DED4",
  "#D1B08A",
  "#4A4D50",
  "#B58657",
  "#7D5630",
];

const prettyLabel = (value: string) => value.replaceAll("_", " ");
const clamp = (value: number, minimum: number, maximum: number) => Math.min(maximum, Math.max(minimum, value));
const roundTo = (value: number, digits = 2) => Number(value.toFixed(digits));
const projectsRoute = "/(tabs)/projects" satisfies Href;

const DockButton = ({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon: IconName;
  active: boolean;
  onPress: () => void;
}) => (
  <Pressable onPress={onPress} style={[styles.dockButton, active && styles.dockButtonActive]}>
    <Ionicons name={icon} size={18} color={active ? theme.colors.white : theme.colors.textMuted} />
    <Text style={[styles.dockButtonLabel, active && styles.dockButtonLabelActive]}>{label}</Text>
  </Pressable>
);

const StudioModeButton = ({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon: IconName;
  active: boolean;
  onPress: () => void;
}) => (
  <Pressable onPress={onPress} style={[styles.modeButton, active && styles.modeButtonActive]}>
    <Ionicons name={icon} size={16} color={active ? theme.colors.white : theme.colors.textMuted} />
    <Text style={[styles.modeButtonLabel, active && styles.modeButtonLabelActive]}>{label}</Text>
  </Pressable>
);

const StudioPanel = ({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) => (
  <View style={styles.panelCard}>
    <View style={styles.panelHeader}>
      <Text style={styles.panelTitle}>{title}</Text>
      {subtitle ? <Text style={styles.panelSubtitle}>{subtitle}</Text> : null}
    </View>
    {children}
  </View>
);

const StepControl = ({
  label,
  value,
  onMinus,
  onPlus,
}: {
  label: string;
  value: string;
  onMinus: () => void;
  onPlus: () => void;
}) => (
  <View style={styles.stepRow}>
    <View style={styles.stepLabelWrap}>
      <Text style={styles.stepLabel}>{label}</Text>
      <Text style={styles.stepValue}>{value}</Text>
    </View>
    <View style={styles.stepActions}>
      <Pressable onPress={onMinus} style={styles.stepButton}>
        <Ionicons name="remove" size={18} color={theme.colors.text} />
      </Pressable>
      <Pressable onPress={onPlus} style={styles.stepButton}>
        <Ionicons name="add" size={18} color={theme.colors.text} />
      </Pressable>
    </View>
  </View>
);

const SwatchButton = ({
  color,
  active,
  onPress,
}: {
  color: string;
  active: boolean;
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    style={[
      styles.swatch,
      { backgroundColor: color },
      active && styles.swatchActive,
    ]}
  />
);

interface ProjectRoomStudioScreenProps {
  initialRoomTool?: RoomTool;
}

export const ProjectRoomStudioScreen = ({
  initialRoomTool = "orbit",
}: ProjectRoomStudioScreenProps) => {
  const insets = useSafeAreaInsets();
  const vm = useProjectEditorViewModel();
  const [roomTool, setRoomTool] = useState<RoomTool>(initialRoomTool);
  const [selectedObjectId, setSelectedObjectId] = useState<string | undefined>();
  const [orbitAngle, setOrbitAngle] = useState(Math.PI / 3);
  const [zoom, setZoom] = useState(1);
  const [showCeiling, setShowCeiling] = useState(true);
  const [walkthroughMode, setWalkthroughMode] = useState(false);
  const [materialTarget, setMaterialTarget] = useState<MaterialTarget>("walls");
  const [exporting, setExporting] = useState<"pdf" | "json" | null>(null);

  const project = vm.project;
  const room = vm.selectedRoom;
  const selectedRoomMeta = roomToolMeta[roomTool];
  const objectCount = project?.rooms.reduce((sum, item) => sum + item.objects.length, 0) ?? 0;
  const selectedObject = room?.objects.find((item) => item.id === selectedObjectId);
  const availableStylePresets = stylePresets;
  const availableMaterials = materialCatalog;
  const suggestedFurniture = useMemo(
    () =>
      room
        ? furnitureCatalog.filter(
            (item) => item.roomTypes.includes(room.type) || item.roomTypes.includes("custom"),
          )
        : furnitureCatalog,
    [room],
  );

  useEffect(() => {
    if (project?.rooms.length && !vm.selectedRoomId) {
      vm.selectRoom(project.rooms[0].id);
    }
  }, [project?.rooms, vm]);

  useEffect(() => {
    if (!selectedObjectId || !room) {
      return;
    }

    const exists = room.objects.some((item) => item.id === selectedObjectId);
    if (!exists) {
      setSelectedObjectId(undefined);
    }
  }, [room, selectedObjectId]);

  const openPlanStudio = useCallback(() => {
    if (!project) {
      return;
    }

    router.push({
      pathname: "/project/[id]/rooms",
      params: { id: project.id },
    });
  }, [project]);

  const handleViewportObjectSelect = useCallback((objectId: string) => {
    setSelectedObjectId(objectId);
    setRoomTool("objects");
  }, []);

  const handleViewportHeightCommit = useCallback(
    (value: number) => {
      if (!room) {
        return;
      }

      vm.updateRoom(room.id, {
        wallHeight: value,
        ceilingHeight: value,
      });
    },
    [room, vm],
  );

  const adjustSelectedObject = (patch: Partial<RoomObject>) => {
    if (!room || !selectedObject) {
      return;
    }

    vm.updateObject(room.id, selectedObject.id, patch);
  };

  const applyMaterial = (material: MaterialDefinition) => {
    if (!room) {
      return;
    }

    if (materialTarget === "object") {
      if (!selectedObject) {
        Alert.alert("Select an object", "Choose a placed object before applying an object material.");
        return;
      }

      vm.updateObject(room.id, selectedObject.id, {
        materialId: material.id,
        color: material.previewColor,
      });
      return;
    }

    if (materialTarget === "floor") {
      vm.updateRoom(room.id, {
        floorMaterialId: material.id,
        floorColor: material.previewColor,
      });
      return;
    }

    if (materialTarget === "ceiling") {
      vm.updateRoom(room.id, {
        ceilingMaterialId: material.id,
        ceilingColor: material.previewColor,
      });
      return;
    }

    vm.updateRoom(room.id, {
      wallMaterialId: material.id,
      wallColor: material.previewColor,
    });
  };

  const applyColor = (color: string) => {
    if (!room) {
      return;
    }

    if (materialTarget === "object") {
      if (!selectedObject) {
        Alert.alert("Select an object", "Choose a placed object before recoloring it.");
        return;
      }

      vm.updateObject(room.id, selectedObject.id, { color });
      return;
    }

    if (materialTarget === "floor") {
      vm.updateRoom(room.id, { floorColor: color });
      return;
    }

    if (materialTarget === "ceiling") {
      vm.updateRoom(room.id, { ceilingColor: color });
      return;
    }

    vm.updateRoom(room.id, { wallColor: color });
  };

  const applyPreset = (presetId: DesignPresetId) => {
    if (!room) {
      return;
    }

    vm.applyPresetToRoom(room.id, presetId);
  };

  const renderObjectInspector = (activeObject: RoomObject) => (
    <StudioPanel title="Object Inspector" subtitle="Tune object transforms without leaving the 3D studio.">
      <InputField
        label="Object name"
        value={activeObject.name}
        onChangeText={(value) => adjustSelectedObject({ name: value })}
      />
      <StepControl
        label="Move X"
        value={`${activeObject.position.x.toFixed(1)} m`}
        onMinus={() =>
          adjustSelectedObject({
            position: {
              ...activeObject.position,
              x: roundTo(activeObject.position.x - 0.2),
            },
          })
        }
        onPlus={() =>
          adjustSelectedObject({
            position: {
              ...activeObject.position,
              x: roundTo(activeObject.position.x + 0.2),
            },
          })
        }
      />
      <StepControl
        label="Move Z"
        value={`${activeObject.position.z.toFixed(1)} m`}
        onMinus={() =>
          adjustSelectedObject({
            position: {
              ...activeObject.position,
              z: roundTo(activeObject.position.z - 0.2),
            },
          })
        }
        onPlus={() =>
          adjustSelectedObject({
            position: {
              ...activeObject.position,
              z: roundTo(activeObject.position.z + 0.2),
            },
          })
        }
      />
      <StepControl
        label="Rotate"
        value={`${Math.round((activeObject.rotation.y * 180) / Math.PI)}°`}
        onMinus={() =>
          adjustSelectedObject({
            rotation: {
              ...activeObject.rotation,
              y: roundTo(activeObject.rotation.y - Math.PI / 8),
            },
          })
        }
        onPlus={() =>
          adjustSelectedObject({
            rotation: {
              ...activeObject.rotation,
              y: roundTo(activeObject.rotation.y + Math.PI / 8),
            },
          })
        }
      />
      <StepControl
        label="Scale"
        value={`${activeObject.scale.x.toFixed(1)}x`}
        onMinus={() =>
          adjustSelectedObject({
            scale: {
              x: clamp(roundTo(activeObject.scale.x - 0.1, 1), 0.4, 3),
              y: clamp(roundTo(activeObject.scale.y - 0.1, 1), 0.4, 3),
              z: clamp(roundTo(activeObject.scale.z - 0.1, 1), 0.4, 3),
            },
          })
        }
        onPlus={() =>
          adjustSelectedObject({
            scale: {
              x: clamp(roundTo(activeObject.scale.x + 0.1, 1), 0.4, 3),
              y: clamp(roundTo(activeObject.scale.y + 0.1, 1), 0.4, 3),
              z: clamp(roundTo(activeObject.scale.z + 0.1, 1), 0.4, 3),
            },
          })
        }
      />
      <View style={styles.inlineActions}>
        <PrimaryButton
          label={activeObject.locked ? "Unlock" : "Lock"}
          onPress={() => adjustSelectedObject({ locked: !activeObject.locked })}
          tone="secondary"
          compact
        />
        <PrimaryButton
          label="Duplicate"
          onPress={() => vm.duplicateObject(room!.id, activeObject.id)}
          tone="ghost"
          compact
        />
        <PrimaryButton
          label="Delete"
          onPress={() => {
            vm.deleteObject(room!.id, activeObject.id);
            setSelectedObjectId(undefined);
          }}
          tone="danger"
          compact
        />
      </View>
    </StudioPanel>
  );

  const renderRoomPanel = () => {
    if (!room) {
      return (
        <StudioPanel title="3D Room Studio" subtitle="You need at least one room shell before switching into room mode.">
          <Text style={styles.inlineHint}>Go back to the 2D plan, trace or add a shell, then return here.</Text>
          <PrimaryButton label="Open Plan Studio" onPress={openPlanStudio} />
        </StudioPanel>
      );
    }

    if (roomTool === "furnish") {
      return (
        <StudioPanel title="Furniture Tray" subtitle="Room-aware placeholder assets keep the workflow moving without blocking on final 3D models.">
          <View style={styles.verticalList}>
            {suggestedFurniture.map((item) => (
              <View key={item.id} style={styles.libraryRow}>
                <View style={styles.libraryMeta}>
                  <Text style={styles.libraryName}>{item.name}</Text>
                  <Text style={styles.libraryDescription}>
                    {prettyLabel(item.category)} · {item.size.width}w x {item.size.depth}d x {item.size.height}h
                  </Text>
                </View>
                <PrimaryButton
                  label="Place"
                  onPress={() => {
                    vm.addObjectFromFurniture(room.id, item);
                    setRoomTool("objects");
                  }}
                  tone="secondary"
                  compact
                />
              </View>
            ))}
          </View>
        </StudioPanel>
      );
    }

    if (roomTool === "paint") {
      return (
        <>
          <StudioPanel title="Style Presets" subtitle="Apply one direction quickly, then override individual materials as needed.">
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.horizontalChoices}>
                {availableStylePresets.map((preset) => (
                  <Pressable
                    key={preset.id}
                    onPress={() => applyPreset(preset.id)}
                    style={[
                      styles.presetChoice,
                      room.presetId === preset.id && styles.presetChoiceActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetChoiceTitle,
                        room.presetId === preset.id && styles.presetChoiceTitleActive,
                      ]}
                    >
                      {preset.name}
                    </Text>
                    <Text
                      style={[
                        styles.presetChoiceBody,
                        room.presetId === preset.id && styles.presetChoiceBodyActive,
                      ]}
                      numberOfLines={3}
                    >
                      {preset.description}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </StudioPanel>

          <StudioPanel title="Material Target" subtitle="Choose what you are currently painting or recladding.">
            <View style={styles.chipWrap}>
              {(["walls", "floor", "ceiling", "object"] as MaterialTarget[]).map((target) => (
                <Pressable
                  key={target}
                  onPress={() => setMaterialTarget(target)}
                  style={[styles.choiceChip, materialTarget === target && styles.choiceChipActive]}
                >
                  <Text
                    style={[
                      styles.choiceChipLabel,
                      materialTarget === target && styles.choiceChipLabelActive,
                    ]}
                  >
                    {prettyLabel(target)}
                  </Text>
                </Pressable>
              ))}
            </View>
            {materialTarget === "object" && !selectedObject ? (
              <Text style={styles.inlineHint}>Select a placed object in the Objects tab before styling it.</Text>
            ) : null}
          </StudioPanel>

          <StudioPanel title="Color Swatches" subtitle="Fast concept testing without hunting through separate menus.">
            <View style={styles.swatchRow}>
              {colorSwatches.map((color) => (
                <SwatchButton
                  key={color}
                  color={color}
                  active={
                    materialTarget === "floor"
                      ? room.floorColor === color
                      : materialTarget === "ceiling"
                        ? room.ceilingColor === color
                        : materialTarget === "object"
                          ? selectedObject?.color === color
                          : room.wallColor === color
                  }
                  onPress={() => applyColor(color)}
                />
              ))}
            </View>
          </StudioPanel>

          <StudioPanel title="Material Library" subtitle="Bundled material definitions with color-first preview for the MVP.">
            <View style={styles.verticalList}>
              {availableMaterials.map((material) => (
                <View key={material.id} style={styles.libraryRow}>
                  <View style={styles.libraryMeta}>
                    <View style={styles.materialTitleRow}>
                      <View style={[styles.materialDot, { backgroundColor: material.previewColor }]} />
                      <Text style={styles.libraryName}>{material.name}</Text>
                    </View>
                    <Text style={styles.libraryDescription}>
                      {prettyLabel(material.category)} · {material.finish}
                    </Text>
                  </View>
                  <PrimaryButton
                    label="Apply"
                    onPress={() => applyMaterial(material)}
                    tone="secondary"
                    compact
                  />
                </View>
              ))}
            </View>
          </StudioPanel>
        </>
      );
    }

    if (roomTool === "objects") {
      return (
        <>
          <StudioPanel title="Object Outliner" subtitle="Placed assets stay visible and selectable without hiding the viewport.">
            {room.objects.length === 0 ? (
              <Text style={styles.inlineHint}>No objects placed yet. Use Furnish to add the first one.</Text>
            ) : (
              <View style={styles.verticalList}>
                {room.objects.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => setSelectedObjectId(item.id)}
                    style={[
                      styles.outlinerRow,
                      selectedObjectId === item.id && styles.outlinerRowActive,
                    ]}
                  >
                    <View style={styles.outlinerTitleRow}>
                      <Text style={styles.outlinerTitle}>{item.name}</Text>
                      <Text style={styles.outlinerBadge}>{item.locked ? "Locked" : "Live"}</Text>
                    </View>
                    <Text style={styles.outlinerMeta}>{prettyLabel(item.category)}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </StudioPanel>

          {selectedObject ? renderObjectInspector(selectedObject) : null}
        </>
      );
    }

    if (roomTool === "export") {
      return (
        <StudioPanel title="Export" subtitle="Keep lightweight handoff options inside the studio for quick reviews.">
          <View style={styles.metricGrid}>
            <View style={styles.metricBlock}>
              <Text style={styles.metricValue}>{project!.rooms.length}</Text>
              <Text style={styles.metricLabel}>ROOMS</Text>
            </View>
            <View style={styles.metricBlock}>
              <Text style={styles.metricValue}>{objectCount}</Text>
              <Text style={styles.metricLabel}>OBJECTS</Text>
            </View>
          </View>
          <PrimaryButton
            label="Export Summary PDF"
            loading={exporting === "pdf"}
            onPress={async () => {
              try {
                setExporting("pdf");
                await services.exportService.exportProjectSummaryPdf(project!);
              } catch (error) {
                Alert.alert("Export failed", error instanceof Error ? error.message : "Please try again.");
              } finally {
                setExporting(null);
              }
            }}
          />
          <PrimaryButton
            label="Share Project JSON"
            loading={exporting === "json"}
            onPress={async () => {
              try {
                setExporting("json");
                await services.exportService.exportSelectionsJson(project!);
              } catch (error) {
                Alert.alert("Export failed", error instanceof Error ? error.message : "Please try again.");
              } finally {
                setExporting(null);
              }
            }}
            tone="secondary"
          />
        </StudioPanel>
      );
    }

    return (
      <>
        <StudioPanel title="Room Camera" subtitle="A lighter dedicated room route keeps the viewport responsive.">
          <Text style={styles.bodyText}>
            Use the gold push-pull handle in the viewport to change room height directly while you orbit.
          </Text>
          <StepControl
            label="Orbit"
            value="Left / Right"
            onMinus={() => setOrbitAngle((value) => value - Math.PI / 10)}
            onPlus={() => setOrbitAngle((value) => value + Math.PI / 10)}
          />
          <StepControl
            label="Zoom"
            value={`${zoom.toFixed(1)}x`}
            onMinus={() => setZoom((value) => clamp(roundTo(value - 0.2, 1), 0.6, 3))}
            onPlus={() => setZoom((value) => clamp(roundTo(value + 0.2, 1), 0.6, 3))}
          />
          <View style={styles.inlineActions}>
            <PrimaryButton
              label={showCeiling ? "Hide Ceiling" : "Show Ceiling"}
              onPress={() => setShowCeiling((value) => !value)}
              tone="secondary"
              compact
            />
            <PrimaryButton
              label={walkthroughMode ? "Orbit Mode" : "Walkthrough"}
              onPress={() => setWalkthroughMode((value) => !value)}
              tone="ghost"
              compact
            />
            <PrimaryButton
              label="Reset"
              onPress={() => {
                setOrbitAngle(Math.PI / 3);
                setZoom(1);
                setWalkthroughMode(false);
                setShowCeiling(true);
              }}
              tone="ghost"
              compact
            />
          </View>
        </StudioPanel>

        <StudioPanel title="Room Summary" subtitle="Stay aware of the shell you are furnishing.">
          <Text style={styles.bodyText}>
            {room.name} · {prettyLabel(room.type)} · {room.dimensions.width}m x {room.dimensions.length}m
          </Text>
          <View style={styles.inlineActions}>
            <PrimaryButton label="Open Plan Studio" onPress={openPlanStudio} tone="secondary" compact />
            <PrimaryButton label="Add Furniture" onPress={() => setRoomTool("furnish")} tone="ghost" compact />
          </View>
        </StudioPanel>
      </>
    );
  };

  if (vm.isLoading) {
    return (
      <LinearGradient
        colors={["#F4EFE7", "#EADFCC", "#DCC8AD"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.container}
      >
        <View style={styles.loadingShell}>
          <ActivityIndicator color={theme.colors.accent} size="large" />
          <Text style={styles.loadingTitle}>Opening room studio</Text>
          <Text style={styles.loadingBody}>
            Preparing the room viewport and recovering the current shell.
          </Text>
        </View>
      </LinearGradient>
    );
  }

  if (!project) {
    return (
      <LinearGradient
        colors={["#F4EFE7", "#EADFCC", "#DCC8AD"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.container}
      >
        <View style={styles.loadingShell}>
          <Ionicons name="alert-circle-outline" size={28} color={theme.colors.accentDeep} />
          <Text style={styles.loadingTitle}>Project unavailable</Text>
          <Text style={styles.loadingBody}>
            The room studio could not load this project yet. Return to Projects and try again.
          </Text>
          <PrimaryButton label="Back to Projects" onPress={() => router.replace(projectsRoute)} />
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={["#F4EFE7", "#EADFCC", "#DCC8AD"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={styles.backgroundGlowTop} />
      <View style={styles.backgroundGlowBottom} />

      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + 10,
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        <View style={styles.topBar}>
          <Pressable onPress={() => router.replace(projectsRoute)} style={styles.navButton}>
            <Ionicons name="arrow-back" size={18} color={theme.colors.white} />
          </Pressable>
          <View style={styles.topBarMeta}>
            <Text style={styles.topBarTitle}>{project.projectName}</Text>
            <Text style={styles.topBarSubtitle}>
              {project.propertyType.toUpperCase()} · {vm.savedIndicator}
            </Text>
          </View>
          <Pressable onPress={() => vm.saveNow()} style={styles.navButton}>
            <Ionicons name="save-outline" size={18} color={theme.colors.white} />
          </Pressable>
        </View>

        <View style={styles.modeRow}>
          <StudioModeButton
            label="2D Plan"
            icon="grid-outline"
            active={false}
            onPress={openPlanStudio}
          />
          <StudioModeButton
            label="3D Room"
            icon="cube-outline"
            active
            onPress={() => undefined}
          />
          <View style={styles.metricPills}>
            <View style={styles.metricPill}>
              <Text style={styles.metricPillText}>{project.rooms.length} rooms</Text>
            </View>
            <View style={styles.metricPill}>
              <Text style={styles.metricPillText}>{objectCount} objects</Text>
            </View>
          </View>
        </View>

        <View style={styles.viewportShell}>
          <View style={styles.viewportHeader}>
            <View style={styles.viewportCopy}>
              <Text style={styles.viewportEyebrow}>ROOM DESIGNER</Text>
              <Text style={styles.viewportTitle}>{room ? room.name : "No room selected"}</Text>
              <Text style={styles.viewportSubtitle}>{selectedRoomMeta.hint}</Text>
            </View>
            <View style={styles.viewportBadges}>
              <View style={styles.viewportBadge}>
                <Text style={styles.viewportBadgeText}>
                  {room ? `${room.dimensions.area} sqm` : "Open plan studio"}
                </Text>
              </View>
              <View style={styles.viewportBadge}>
                <Text style={styles.viewportBadgeText}>{project.status.replaceAll("_", " ")}</Text>
              </View>
            </View>
          </View>

          <View style={styles.viewportCanvas}>
            {room ? (
              <RoomViewportChrome
                room={room}
                selectedObjectId={selectedObjectId}
                orbitAngle={orbitAngle}
                zoom={zoom}
                showCeiling={showCeiling}
                walkthroughMode={walkthroughMode}
                onSelectObject={handleViewportObjectSelect}
                onCommitHeightChange={handleViewportHeightCommit}
              />
            ) : (
              <View style={styles.roomEmptyViewport}>
                <Ionicons name="cube-outline" size={28} color="rgba(255,255,255,0.72)" />
                <Text style={styles.roomEmptyTitle}>No room selected</Text>
                <Text style={styles.roomEmptyBody}>Open the plan studio, create a shell, then come back to the room designer.</Text>
                <PrimaryButton label="Open Plan Studio" onPress={openPlanStudio} />
              </View>
            )}
          </View>

          <View style={styles.viewportQuickActions}>
            <Pressable onPress={() => setRoomTool("furnish")} style={styles.quickAction}>
              <Ionicons name="cube-outline" size={16} color={theme.colors.white} />
              <Text style={styles.quickActionText}>Place</Text>
            </Pressable>
            <Pressable onPress={() => setRoomTool("paint")} style={styles.quickAction}>
              <Ionicons name="color-palette-outline" size={16} color={theme.colors.white} />
              <Text style={styles.quickActionText}>Paint</Text>
            </Pressable>
            <Pressable onPress={openPlanStudio} style={styles.quickAction}>
              <Ionicons name="grid-outline" size={16} color={theme.colors.white} />
              <Text style={styles.quickActionText}>Plan</Text>
            </Pressable>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.roomRail}>
          {project.rooms.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => vm.selectRoom(item.id)}
              style={[styles.roomChip, vm.selectedRoomId === item.id && styles.roomChipActive]}
            >
              <Text style={[styles.roomChipLabel, vm.selectedRoomId === item.id && styles.roomChipLabelActive]}>
                {item.name}
              </Text>
              <Text style={[styles.roomChipMeta, vm.selectedRoomId === item.id && styles.roomChipMetaActive]}>
                {item.objects.length} obj
              </Text>
            </Pressable>
          ))}
          {!project.rooms.length ? (
            <View style={styles.roomChipEmpty}>
              <Text style={styles.roomChipEmptyText}>Add a room shell in the plan studio to populate this list.</Text>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.dock}>
          {(Object.entries(roomToolMeta) as Array<[RoomTool, (typeof roomToolMeta)[RoomTool]]>).map(
            ([key, value]) => (
              <DockButton
                key={key}
                label={value.label}
                icon={value.icon}
                active={roomTool === key}
                onPress={() => setRoomTool(key)}
              />
            ),
          )}
        </View>

        <ScrollView
          style={styles.panelScroll}
          contentContainerStyle={styles.panelContent}
          showsVerticalScrollIndicator={false}
        >
          {renderRoomPanel()}
        </ScrollView>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingShell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.xl,
  },
  loadingTitle: {
    color: theme.colors.text,
    fontSize: 24,
    fontFamily: theme.typography.headingFamily,
    textAlign: "center",
  },
  loadingBody: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    maxWidth: 320,
  },
  backgroundGlowTop: {
    position: "absolute",
    top: -120,
    right: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(181,134,87,0.14)",
  },
  backgroundGlowBottom: {
    position: "absolute",
    bottom: -160,
    left: -90,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: "rgba(103,74,47,0.12)",
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.md,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
    backgroundColor: "rgba(27,24,21,0.94)",
    borderRadius: theme.radii.xl,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    ...theme.shadows.hero,
  },
  navButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  topBarMeta: {
    flex: 1,
    gap: 2,
  },
  topBarTitle: {
    color: theme.colors.white,
    fontSize: 20,
    fontFamily: theme.typography.headingFamily,
  },
  topBarSubtitle: {
    color: "rgba(255,255,255,0.64)",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  modeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    flexWrap: "wrap",
  },
  modeButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: theme.radii.pill,
    backgroundColor: "rgba(255,255,255,0.68)",
    borderWidth: 1,
    borderColor: "rgba(34,28,22,0.08)",
  },
  modeButtonActive: {
    backgroundColor: theme.colors.charcoal,
    borderColor: theme.colors.charcoal,
  },
  modeButtonLabel: {
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  modeButtonLabelActive: {
    color: theme.colors.white,
  },
  metricPills: {
    flexDirection: "row",
    gap: theme.spacing.xs,
    marginLeft: "auto",
    flexWrap: "wrap",
  },
  metricPill: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: theme.radii.pill,
    backgroundColor: "rgba(255,255,255,0.64)",
    borderWidth: 1,
    borderColor: "rgba(34,28,22,0.08)",
  },
  metricPillText: {
    color: theme.colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  viewportShell: {
    flex: 1,
    minHeight: 360,
    backgroundColor: "#1A1817",
    borderRadius: theme.radii.xl,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    overflow: "hidden",
  },
  viewportHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  viewportCopy: {
    flex: 1,
    gap: 4,
  },
  viewportEyebrow: {
    color: "rgba(255,255,255,0.46)",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.3,
  },
  viewportTitle: {
    color: theme.colors.white,
    fontSize: 30,
    fontFamily: theme.typography.headingFamily,
  },
  viewportSubtitle: {
    color: "rgba(255,255,255,0.68)",
    fontSize: 13,
    lineHeight: 18,
  },
  viewportBadges: {
    gap: theme.spacing.xs,
    alignItems: "flex-end",
  },
  viewportBadge: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: theme.radii.pill,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  viewportBadgeText: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 12,
    fontWeight: "700",
  },
  viewportCanvas: {
    flex: 1,
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.md,
  },
  roomEmptyViewport: {
    flex: 1,
    borderRadius: theme.radii.lg,
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing.sm,
    backgroundColor: "#171A1F",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    paddingHorizontal: theme.spacing.xl,
  },
  roomEmptyTitle: {
    color: theme.colors.white,
    fontSize: 18,
    fontWeight: "700",
  },
  roomEmptyBody: {
    color: "rgba(255,255,255,0.62)",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
  viewportQuickActions: {
    flexDirection: "row",
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.md,
  },
  quickAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radii.pill,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  quickActionText: {
    color: theme.colors.white,
    fontSize: 12,
    fontWeight: "700",
  },
  roomRail: {
    gap: theme.spacing.sm,
    paddingRight: theme.spacing.sm,
  },
  roomChip: {
    minWidth: 132,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: theme.radii.lg,
    backgroundColor: "rgba(255,255,255,0.74)",
    borderWidth: 1,
    borderColor: "rgba(34,28,22,0.08)",
    gap: 4,
  },
  roomChipActive: {
    backgroundColor: theme.colors.charcoal,
    borderColor: theme.colors.charcoal,
  },
  roomChipLabel: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  roomChipLabelActive: {
    color: theme.colors.white,
  },
  roomChipMeta: {
    color: theme.colors.textMuted,
    fontSize: 12,
  },
  roomChipMetaActive: {
    color: "rgba(255,255,255,0.62)",
  },
  roomChipEmpty: {
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  roomChipEmptyText: {
    color: theme.colors.textMuted,
    fontSize: 13,
  },
  dock: {
    flexDirection: "row",
    gap: theme.spacing.xs,
    padding: 8,
    borderRadius: theme.radii.xl,
    backgroundColor: "rgba(255,255,255,0.66)",
    borderWidth: 1,
    borderColor: "rgba(34,28,22,0.08)",
  },
  dockButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: theme.radii.lg,
  },
  dockButtonActive: {
    backgroundColor: theme.colors.charcoal,
  },
  dockButtonLabel: {
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
  },
  dockButtonLabelActive: {
    color: theme.colors.white,
  },
  panelScroll: {
    maxHeight: 316,
  },
  panelContent: {
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  panelCard: {
    backgroundColor: "rgba(255,253,249,0.92)",
    borderRadius: theme.radii.xl,
    borderWidth: 1,
    borderColor: "rgba(34,28,22,0.08)",
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    ...theme.shadows.card,
  },
  panelHeader: {
    gap: 4,
  },
  panelTitle: {
    color: theme.colors.text,
    fontSize: 22,
    fontFamily: theme.typography.headingFamily,
  },
  panelSubtitle: {
    color: theme.colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  inlineHint: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  bodyText: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  verticalList: {
    gap: theme.spacing.sm,
  },
  libraryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing.md,
    paddingVertical: 2,
  },
  libraryMeta: {
    flex: 1,
    gap: 4,
  },
  libraryName: {
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  libraryDescription: {
    color: theme.colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  horizontalChoices: {
    flexDirection: "row",
    gap: theme.spacing.sm,
  },
  presetChoice: {
    width: 188,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: "rgba(34,28,22,0.1)",
    backgroundColor: "rgba(255,255,255,0.82)",
    padding: theme.spacing.md,
    gap: 8,
  },
  presetChoiceActive: {
    backgroundColor: theme.colors.charcoal,
    borderColor: theme.colors.charcoal,
  },
  presetChoiceTitle: {
    color: theme.colors.text,
    fontWeight: "700",
    fontSize: 15,
  },
  presetChoiceTitleActive: {
    color: theme.colors.white,
  },
  presetChoiceBody: {
    color: theme.colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  presetChoiceBodyActive: {
    color: "rgba(255,255,255,0.68)",
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
  choiceChip: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: theme.radii.pill,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderWidth: 1,
    borderColor: "rgba(34,28,22,0.08)",
  },
  choiceChipActive: {
    backgroundColor: theme.colors.charcoal,
    borderColor: theme.colors.charcoal,
  },
  choiceChipLabel: {
    color: theme.colors.text,
    fontSize: 12,
    fontWeight: "700",
  },
  choiceChipLabelActive: {
    color: theme.colors.white,
  },
  swatchRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "rgba(34,28,22,0.08)",
  },
  swatchActive: {
    borderColor: theme.colors.charcoal,
    transform: [{ scale: 1.08 }],
  },
  materialTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  materialDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  outlinerRow: {
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: "rgba(34,28,22,0.08)",
    backgroundColor: "rgba(255,255,255,0.84)",
    padding: theme.spacing.md,
    gap: 4,
  },
  outlinerRowActive: {
    backgroundColor: "rgba(24,23,22,0.96)",
    borderColor: "rgba(24,23,22,0.96)",
  },
  outlinerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing.sm,
  },
  outlinerTitle: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  outlinerMeta: {
    color: theme.colors.textMuted,
    fontSize: 12,
  },
  outlinerBadge: {
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
  },
  metricGrid: {
    flexDirection: "row",
    gap: theme.spacing.sm,
    flexWrap: "wrap",
  },
  metricBlock: {
    minWidth: 96,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: theme.radii.lg,
    backgroundColor: "rgba(255,255,255,0.84)",
    borderWidth: 1,
    borderColor: "rgba(34,28,22,0.08)",
    gap: 2,
  },
  metricValue: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  metricLabel: {
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing.md,
  },
  stepLabelWrap: {
    flex: 1,
    gap: 4,
  },
  stepLabel: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  stepValue: {
    color: theme.colors.textMuted,
    fontSize: 12,
  },
  stepActions: {
    flexDirection: "row",
    gap: theme.spacing.xs,
  },
  stepButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.88)",
    borderWidth: 1,
    borderColor: "rgba(34,28,22,0.08)",
  },
  inlineActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
});
