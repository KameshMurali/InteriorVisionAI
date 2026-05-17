import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useMemo, useState, type ComponentProps, type ReactNode } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { theme } from "@/Core/Theme/theme";
import { FloorPlanCanvas } from "@/Features/FloorPlanEditor/components/FloorPlanCanvas";
import type {
  DesignPresetId,
  MaterialDefinition,
  Point2D,
  RoomObject,
  RoomType,
} from "@/Models/domain";
import { services } from "@/Services";
import { InputField } from "@/UI/components/InputField";
import { PrimaryButton } from "@/UI/components/PrimaryButton";
import {
  distanceBetweenPoints,
  edgeAngleDegrees,
  interiorAngleDegrees,
  rotatePolygon,
  scalePolygon,
  setEdgeLength,
  translatePolygon,
} from "@/Utilities/geometry";
import { useProjectEditorViewModel } from "@/ViewModels/useProjectEditorViewModel";

type IconName = ComponentProps<typeof Ionicons>["name"];
type StudioViewMode = "plan" | "room";
type PlanTool = "select" | "draw" | "shells" | "rooms" | "inspect";
type RoomTool = "orbit" | "furnish" | "paint" | "objects" | "export";
type MaterialTarget = "walls" | "floor" | "ceiling" | "object";
type PlanDragConstraintMode = "free" | "lock_horizontal" | "lock_vertical" | "lock_angle";
type RoomViewportChromeModule = typeof import("../RoomDesigner3D/components/RoomViewportChrome");
type StylePresetsModule = typeof import("../../Resources/Assets/stylePresets");
type FurnitureCatalogModule = typeof import("../../Resources/SampleModels/furnitureCatalog");
type MaterialCatalogModule = typeof import("../../Resources/Textures/materialCatalog");

const roomTypes: RoomType[] = [
  "living_room",
  "master_bedroom",
  "bedroom",
  "kitchen",
  "dining",
  "bathroom",
  "balcony",
  "backyard",
  "office",
  "storage",
  "custom",
];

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

const shellPresets: Array<{ type: RoomType; title: string; description: string }> = [
  {
    type: "living_room",
    title: "Living Shell",
    description: "Wide rectangular social space for lounges and open hosting.",
  },
  {
    type: "bedroom",
    title: "Bedroom Shell",
    description: "Balanced proportions for a fast bedroom blockout.",
  },
  {
    type: "kitchen",
    title: "Kitchen Shell",
    description: "Compact working core with enough width for an island later.",
  },
  {
    type: "bathroom",
    title: "Bathroom Shell",
    description: "Tighter utility shell ready for vanity and shower layout.",
  },
  {
    type: "custom",
    title: "Irregular Shell",
    description: "Five-point room massing for angled or non-rectilinear spaces.",
  },
];

const planToolMeta: Record<PlanTool, { label: string; icon: IconName; hint: string }> = {
  select: {
    label: "Select",
    icon: "scan-outline",
    hint: "Review the plan, select rooms, and jump into focused editing.",
  },
  draw: {
    label: "Draw",
    icon: "create-outline",
    hint: "Tap around the plan to trace a room polygon point by point.",
  },
  shells: {
    label: "Shells",
    icon: "square-outline",
    hint: "Drop in quick room shells, then refine them with transforms.",
  },
  rooms: {
    label: "Rooms",
    icon: "albums-outline",
    hint: "Use the mobile outliner to manage room shells like a modeling list.",
  },
  inspect: {
    label: "Inspect",
    icon: "options-outline",
    hint: "Adjust height, openings, notes, and other room properties.",
  },
};

const dragConstraintModeMeta: Record<
  PlanDragConstraintMode,
  { label: string; hint: string }
> = {
  free: {
    label: "Free",
    hint: "Drag corners and walls without directional constraints.",
  },
  lock_horizontal: {
    label: "Lock Horizontal",
    hint: "Keep corner drags flat on the current Y axis while you reshape the shell.",
  },
  lock_vertical: {
    label: "Lock Vertical",
    hint: "Keep corner drags straight on the current X axis for cleaner orthogonal edits.",
  },
  lock_angle: {
    label: "Lock Angle",
    hint: "Snap corner drags to fixed angular increments for more deliberate drafting.",
  },
};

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

const prettyLabel = (value: string) => value.replaceAll("_", " ");
const clamp = (value: number, minimum: number, maximum: number) => Math.min(maximum, Math.max(minimum, value));
const roundTo = (value: number, digits = 2) => Number(value.toFixed(digits));

const createTemplatePolygon = (type: RoomType, offset: number): Point2D[] => {
  const shifted = (points: Point2D[]) =>
    points.map((point) => ({
      x: point.x + offset,
      y: point.y + offset,
    }));

  const templates: Record<RoomType, Point2D[]> = {
    living_room: shifted([
      { x: 72, y: 88 },
      { x: 340, y: 88 },
      { x: 340, y: 254 },
      { x: 72, y: 254 },
    ]),
    master_bedroom: shifted([
      { x: 112, y: 100 },
      { x: 330, y: 100 },
      { x: 330, y: 256 },
      { x: 112, y: 256 },
    ]),
    bedroom: shifted([
      { x: 120, y: 118 },
      { x: 310, y: 118 },
      { x: 310, y: 258 },
      { x: 120, y: 258 },
    ]),
    kitchen: shifted([
      { x: 94, y: 120 },
      { x: 286, y: 120 },
      { x: 286, y: 248 },
      { x: 94, y: 248 },
    ]),
    dining: shifted([
      { x: 120, y: 90 },
      { x: 316, y: 90 },
      { x: 316, y: 226 },
      { x: 120, y: 226 },
    ]),
    bathroom: shifted([
      { x: 142, y: 112 },
      { x: 260, y: 112 },
      { x: 260, y: 220 },
      { x: 142, y: 220 },
    ]),
    balcony: shifted([
      { x: 104, y: 156 },
      { x: 320, y: 156 },
      { x: 320, y: 226 },
      { x: 104, y: 226 },
    ]),
    backyard: shifted([
      { x: 68, y: 140 },
      { x: 350, y: 140 },
      { x: 350, y: 288 },
      { x: 68, y: 288 },
    ]),
    office: shifted([
      { x: 102, y: 102 },
      { x: 284, y: 102 },
      { x: 284, y: 232 },
      { x: 102, y: 232 },
    ]),
    storage: shifted([
      { x: 140, y: 132 },
      { x: 252, y: 132 },
      { x: 252, y: 218 },
      { x: 140, y: 218 },
    ]),
    custom: shifted([
      { x: 98, y: 100 },
      { x: 288, y: 100 },
      { x: 322, y: 208 },
      { x: 224, y: 282 },
      { x: 100, y: 242 },
    ]),
  };

  return templates[type];
};

const getRoomViewportChrome = () =>
  (require("../RoomDesigner3D/components/RoomViewportChrome") as RoomViewportChromeModule)
    .RoomViewportChrome;

const getStylePresets = () =>
  (require("../../Resources/Assets/stylePresets") as StylePresetsModule).stylePresets;

const getFurnitureCatalog = () =>
  (require("../../Resources/SampleModels/furnitureCatalog") as FurnitureCatalogModule)
    .furnitureCatalog;

const getMaterialCatalog = () =>
  (require("../../Resources/Textures/materialCatalog") as MaterialCatalogModule).materialCatalog;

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

const projectsRoute = "/(tabs)/projects" satisfies Href;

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

interface ProjectStudioScreenProps {
  initialViewMode?: StudioViewMode;
  initialPlanTool?: PlanTool;
  initialRoomTool?: RoomTool;
}

export const ProjectStudioScreen = ({
  initialViewMode = "plan",
  initialPlanTool = "select",
  initialRoomTool = "orbit",
}: ProjectStudioScreenProps) => {
  const insets = useSafeAreaInsets();
  const vm = useProjectEditorViewModel();

  const [viewMode, setViewMode] = useState<StudioViewMode>(initialViewMode);
  const [planTool, setPlanTool] = useState<PlanTool>(initialPlanTool);
  const [roomTool, setRoomTool] = useState<RoomTool>(initialRoomTool);
  const [draftPoints, setDraftPoints] = useState<Point2D[]>([]);
  const [draftRoomName, setDraftRoomName] = useState("");
  const [draftRoomType, setDraftRoomType] = useState<RoomType>("living_room");
  const [selectedObjectId, setSelectedObjectId] = useState<string | undefined>();
  const [orbitAngle, setOrbitAngle] = useState(Math.PI / 3);
  const [zoom, setZoom] = useState(1);
  const [showCeiling, setShowCeiling] = useState(true);
  const [walkthroughMode, setWalkthroughMode] = useState(false);
  const [materialTarget, setMaterialTarget] = useState<MaterialTarget>("walls");
  const [exporting, setExporting] = useState<"pdf" | "json" | null>(null);
  const [selectedPlanVertexIndex, setSelectedPlanVertexIndex] = useState<number | null>(null);
  const [selectedPlanEdgeIndex, setSelectedPlanEdgeIndex] = useState<number | null>(null);
  const [edgeLengthInput, setEdgeLengthInput] = useState("");
  const [vertexXInput, setVertexXInput] = useState("");
  const [vertexYInput, setVertexYInput] = useState("");
  const [dragConstraintMode, setDragConstraintMode] = useState<PlanDragConstraintMode>("free");

  const project = vm.project;
  const room = vm.selectedRoom;
  const objectCount = project?.rooms.reduce((sum, item) => sum + item.objects.length, 0) ?? 0;
  const selectedObject = room?.objects.find((item) => item.id === selectedObjectId);
  const suggestedFurniture = useMemo(
    () => {
      if (roomTool !== "furnish") {
        return [];
      }

      const furnitureCatalog = getFurnitureCatalog();
      return room
        ? furnitureCatalog.filter(
            (item) => item.roomTypes.includes(room.type) || item.roomTypes.includes("custom"),
          )
        : furnitureCatalog;
    },
    [room, roomTool],
  );
  const availableStylePresets = useMemo(
    () => (roomTool === "paint" ? getStylePresets() : []),
    [roomTool],
  );
  const availableMaterials = useMemo(
    () => (roomTool === "paint" ? getMaterialCatalog() : []),
    [roomTool],
  );

  useEffect(() => {
    if (project?.rooms.length && !vm.selectedRoomId) {
      vm.selectRoom(project.rooms[0].id);
    }
  }, [project?.rooms, vm]);

  useEffect(() => {
    if (viewMode === "room" && !room && project?.rooms[0]) {
      vm.selectRoom(project.rooms[0].id);
    }
  }, [project?.rooms, room, viewMode, vm]);

  useEffect(() => {
    if (!selectedObjectId || !room) {
      return;
    }

    const exists = room.objects.some((item) => item.id === selectedObjectId);
    if (!exists) {
      setSelectedObjectId(undefined);
    }
  }, [room, selectedObjectId]);

  useEffect(() => {
    setSelectedPlanVertexIndex(null);
    setSelectedPlanEdgeIndex(null);
    setEdgeLengthInput("");
    setVertexXInput("");
    setVertexYInput("");
  }, [room?.id]);

  const selectedPlanMeta = planToolMeta[planTool];
  const selectedRoomMeta = roomToolMeta[roomTool];
  const RoomViewportChrome = useMemo(() => getRoomViewportChrome(), []);
  const selectedEdgeMetrics = useMemo(() => {
    if (!room || selectedPlanEdgeIndex === null) {
      return null;
    }

    const nextIndex = (selectedPlanEdgeIndex + 1) % room.polygonPoints.length;
    const startPoint = room.polygonPoints[selectedPlanEdgeIndex];
    const endPoint = room.polygonPoints[nextIndex];

    return {
      edgeIndex: selectedPlanEdgeIndex,
      startPoint,
      endPoint,
      lengthMeters: Number((distanceBetweenPoints(startPoint, endPoint) / 40).toFixed(2)),
      angleDegrees: edgeAngleDegrees(startPoint, endPoint),
    };
  }, [room, selectedPlanEdgeIndex]);
  const selectedVertexMetrics = useMemo(() => {
    if (!room || selectedPlanVertexIndex === null) {
      return null;
    }

    const previousIndex =
      (selectedPlanVertexIndex - 1 + room.polygonPoints.length) % room.polygonPoints.length;
    const nextIndex = (selectedPlanVertexIndex + 1) % room.polygonPoints.length;
    const vertex = room.polygonPoints[selectedPlanVertexIndex];

    return {
      vertexIndex: selectedPlanVertexIndex,
      xMeters: Number((vertex.x / 40).toFixed(2)),
      yMeters: Number((vertex.y / 40).toFixed(2)),
      angleDegrees: interiorAngleDegrees(
        room.polygonPoints[previousIndex],
        vertex,
        room.polygonPoints[nextIndex],
      ),
    };
  }, [room, selectedPlanVertexIndex]);

  useEffect(() => {
    setEdgeLengthInput(selectedEdgeMetrics ? String(selectedEdgeMetrics.lengthMeters) : "");
  }, [selectedEdgeMetrics]);

  useEffect(() => {
    setVertexXInput(selectedVertexMetrics ? String(selectedVertexMetrics.xMeters) : "");
    setVertexYInput(selectedVertexMetrics ? String(selectedVertexMetrics.yMeters) : "");
  }, [selectedVertexMetrics]);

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
          <Text style={styles.loadingTitle}>Opening modeling studio</Text>
          <Text style={styles.loadingBody}>
            Preparing the project shell, recovering local draft state, and warming up the editor.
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
            The editor could not load this project yet. Return to Projects and try opening it again.
          </Text>
          <PrimaryButton
            label="Back to Projects"
            onPress={() => router.replace(projectsRoute)}
          />
        </View>
      </LinearGradient>
    );
  }

  const openRoomView = () => {
    if (!project.rooms.length) {
      Alert.alert("No rooms yet", "Draw or add a room shell in 2D before switching into the 3D room studio.");
      return;
    }

    setViewMode("room");
    setRoomTool("orbit");
  };

  const saveDraftRoom = () => {
    if (draftPoints.length < 3) {
      Alert.alert("Incomplete shell", "Add at least three points to complete the room outline.");
      return;
    }

    vm.addRoom({
      name: draftRoomName.trim() || "Untitled Room",
      type: draftRoomType,
      polygonPoints: draftPoints,
    });
    setDraftPoints([]);
    setDraftRoomName("");
    handlePlanToolChange("inspect");
  };

  const addShellPreset = (definition: { type: RoomType; title: string }) => {
    const offset = project.rooms.length * 24;
    vm.addRoom({
      name: definition.title.replace(" Shell", ""),
      type: definition.type,
      polygonPoints: createTemplatePolygon(definition.type, offset),
    });
    handlePlanToolChange("rooms");
  };

  const updateSelectedRoomPolygon = (transformer: (current: Point2D[]) => Point2D[]) => {
    if (!room) {
      return;
    }

    vm.updateRoom(room.id, {
      polygonPoints: transformer(room.polygonPoints),
    });
  };

  const applyExactEdgeLength = () => {
    if (!room || selectedPlanEdgeIndex === null) {
      Alert.alert("No wall selected", "Tap or drag a wall handle in the plan editor first.");
      return;
    }

    const parsedMeters = Number(edgeLengthInput);
    if (!Number.isFinite(parsedMeters) || parsedMeters <= 0.2) {
      Alert.alert("Invalid length", "Enter a wall length greater than 0.20 meters.");
      return;
    }

    vm.updateRoom(room.id, {
      polygonPoints: setEdgeLength(room.polygonPoints, selectedPlanEdgeIndex, parsedMeters * 40),
    });
  };

  const applyExactVertexCoordinates = () => {
    if (!room || selectedPlanVertexIndex === null) {
      Alert.alert("No corner selected", "Tap or drag a corner handle in the plan editor first.");
      return;
    }

    const parsedXMeters = Number(vertexXInput);
    const parsedYMeters = Number(vertexYInput);
    if (
      !Number.isFinite(parsedXMeters) ||
      !Number.isFinite(parsedYMeters) ||
      parsedXMeters < 0 ||
      parsedYMeters < 0
    ) {
      Alert.alert("Invalid coordinates", "Enter numeric X and Y coordinates in meters.");
      return;
    }

    const nextPoints = [...room.polygonPoints];
    nextPoints[selectedPlanVertexIndex] = {
      x: roundTo(parsedXMeters * 40),
      y: roundTo(parsedYMeters * 40),
    };

    vm.updateRoom(room.id, {
      polygonPoints: nextPoints,
    });
  };

  const renderDragConstraintControls = () => (
    <>
      <Text style={styles.sectionLabel}>Drag constraint</Text>
      <View style={styles.chipWrap}>
        {(Object.entries(dragConstraintModeMeta) as Array<
          [PlanDragConstraintMode, (typeof dragConstraintModeMeta)[PlanDragConstraintMode]]
        >).map(([modeKey, meta]) => (
          <Pressable
            key={modeKey}
            onPress={() => setDragConstraintMode(modeKey)}
            style={[styles.choiceChip, dragConstraintMode === modeKey && styles.choiceChipActive]}
          >
            <Text
              style={[
                styles.choiceChipLabel,
                dragConstraintMode === modeKey && styles.choiceChipLabelActive,
              ]}
            >
              {meta.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.inlineHint}>{dragConstraintModeMeta[dragConstraintMode].hint}</Text>
    </>
  );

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

      vm.updateObject(room.id, selectedObject.id, {
        color,
      });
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

    const preset = getStylePresets().find((item) => item.id === presetId);
    if (!preset) {
      return;
    }

    vm.applyPresetToRoom(room.id, presetId);
  };

  const adjustSelectedObject = (patch: Partial<RoomObject>) => {
    if (!room || !selectedObject) {
      return;
    }

    vm.updateObject(room.id, selectedObject.id, patch);
  };

  const handlePlanToolChange = useCallback(
    (nextTool: PlanTool) => {
      setPlanTool(nextTool);

      if (nextTool !== "draw" && !vm.selectedRoomId && project?.rooms[0]) {
        vm.selectRoom(project.rooms[0].id);
      }
    },
    [project?.rooms, vm],
  );

  const renderPlanPanel = () => {
    if (planTool === "draw") {
      return (
        <>
          <StudioPanel title="Trace Room Shell" subtitle="Tap the plan to mark corners, then save the polygon as a room.">
            <Text style={styles.inlineHint}>
              {draftPoints.length
                ? `${draftPoints.length} point${draftPoints.length === 1 ? "" : "s"} captured`
                : "No points yet. Tap the plan to start tracing."}
            </Text>
            <InputField
              label="Room name"
              value={draftRoomName}
              onChangeText={setDraftRoomName}
              placeholder="Grand Living Room"
            />
            <View style={styles.chipWrap}>
              {roomTypes.map((type) => (
                <Pressable
                  key={type}
                  onPress={() => setDraftRoomType(type)}
                  style={[styles.choiceChip, draftRoomType === type && styles.choiceChipActive]}
                >
                  <Text
                    style={[
                      styles.choiceChipLabel,
                      draftRoomType === type && styles.choiceChipLabelActive,
                    ]}
                  >
                    {prettyLabel(type)}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.inlineActions}>
              <PrimaryButton
                label="Undo Point"
                onPress={() => setDraftPoints((current) => current.slice(0, -1))}
                tone="secondary"
                compact
                disabled={!draftPoints.length}
              />
              <PrimaryButton
                label="Clear Draft"
                onPress={() => setDraftPoints([])}
                tone="ghost"
                compact
                disabled={!draftPoints.length}
              />
            </View>
            <PrimaryButton label="Save Room Shell" onPress={saveDraftRoom} />
          </StudioPanel>

          <StudioPanel title="Why This Feels Better" subtitle="SketchUp-like work starts with direct modeling, not forms hidden on another screen.">
            <Text style={styles.bodyText}>
              The plan stays visible while you draw, so the shell, selection, and save action all happen in the same place.
            </Text>
          </StudioPanel>
        </>
      );
    }

    if (planTool === "shells") {
      return (
        <>
          <StudioPanel title="Quick Shell Library" subtitle="Drop in rough room masses first, then move, scale, or rotate them in the outliner.">
            <View style={styles.verticalList}>
              {shellPresets.map((shell) => (
                <View key={shell.title} style={styles.libraryRow}>
                  <View style={styles.libraryMeta}>
                    <Text style={styles.libraryName}>{shell.title}</Text>
                    <Text style={styles.libraryDescription}>{shell.description}</Text>
                  </View>
                  <PrimaryButton
                    label="Add"
                    onPress={() => addShellPreset(shell)}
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

    if (planTool === "rooms") {
      return (
        <>
          <StudioPanel title="Room Outliner" subtitle="A mobile scene list for room shells, inspired by layer and component workflows.">
            <View style={styles.verticalList}>
              {project.rooms.length === 0 ? (
                <Text style={styles.inlineHint}>No rooms yet. Add a shell or start tracing.</Text>
              ) : (
                project.rooms.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => vm.selectRoom(item.id)}
                    style={[
                      styles.outlinerRow,
                      vm.selectedRoomId === item.id && styles.outlinerRowActive,
                    ]}
                  >
                    <View style={styles.outlinerTitleRow}>
                      <Text style={styles.outlinerTitle}>{item.name}</Text>
                      <Text style={styles.outlinerBadge}>{item.objects.length} obj</Text>
                    </View>
                    <Text style={styles.outlinerMeta}>
                      {prettyLabel(item.type)} · {item.dimensions.area} sqm
                    </Text>
                  </Pressable>
                ))
              )}
            </View>
          </StudioPanel>

          {room ? (
            <StudioPanel title="Shell Transforms" subtitle="Move, rotate, or scale the selected room without leaving the plan viewport.">
              <StepControl
                label="Move Horizontally"
                value="Shift along X"
                onMinus={() => updateSelectedRoomPolygon((points) => translatePolygon(points, -12, 0))}
                onPlus={() => updateSelectedRoomPolygon((points) => translatePolygon(points, 12, 0))}
              />
              <StepControl
                label="Move Vertically"
                value="Shift along Y"
                onMinus={() => updateSelectedRoomPolygon((points) => translatePolygon(points, 0, -12))}
                onPlus={() => updateSelectedRoomPolygon((points) => translatePolygon(points, 0, 12))}
              />
              <StepControl
                label="Scale Shell"
                value={`${room.dimensions.area} sqm`}
                onMinus={() => updateSelectedRoomPolygon((points) => scalePolygon(points, 0.94))}
                onPlus={() => updateSelectedRoomPolygon((points) => scalePolygon(points, 1.06))}
              />
              <StepControl
                label="Rotate Shell"
                value="15 degree increments"
                onMinus={() => updateSelectedRoomPolygon((points) => rotatePolygon(points, -15))}
                onPlus={() => updateSelectedRoomPolygon((points) => rotatePolygon(points, 15))}
              />
              <StepControl
                label="Wall Height"
                value={`${room.wallHeight.toFixed(1)} m`}
                onMinus={() => vm.updateRoom(room.id, { wallHeight: clamp(roundTo(room.wallHeight - 0.2, 1), 2.4, 5) })}
                onPlus={() => vm.updateRoom(room.id, { wallHeight: clamp(roundTo(room.wallHeight + 0.2, 1), 2.4, 5) })}
              />
              <StepControl
                label="Wall Thickness"
                value={`${room.wallThickness.toFixed(2)} m`}
                onMinus={() => vm.updateRoom(room.id, { wallThickness: clamp(roundTo(room.wallThickness - 0.02), 0.1, 0.4) })}
                onPlus={() => vm.updateRoom(room.id, { wallThickness: clamp(roundTo(room.wallThickness + 0.02), 0.1, 0.4) })}
              />
              {renderDragConstraintControls()}
              <View style={styles.inlineActions}>
                <PrimaryButton label="Duplicate" onPress={() => vm.duplicateRoom(room.id)} tone="secondary" compact />
                <PrimaryButton label="Delete" onPress={() => vm.deleteRoom(room.id)} tone="danger" compact />
                <PrimaryButton
                  label="Open in 3D"
                  onPress={() => {
                    setViewMode("room");
                    setRoomTool("orbit");
                  }}
                  tone="ghost"
                  compact
                />
              </View>
            </StudioPanel>
          ) : null}
        </>
      );
    }

    if (planTool === "inspect") {
      return (
        <>
          <StudioPanel title="Room Inspector" subtitle="Selected room metadata, openings, and overall shell settings.">
            {room ? (
              <>
                <InputField
                  label="Room name"
                  value={room.name}
                  onChangeText={(value) => vm.updateRoom(room.id, { name: value })}
                />
                <Text style={styles.bodyText}>
                  {prettyLabel(room.type)} · {room.dimensions.width}m x {room.dimensions.length}m · {room.dimensions.area} sqm
                </Text>
                {!selectedEdgeMetrics && !selectedVertexMetrics ? (
                  <Text style={styles.bodyText}>
                    Tap or drag a wall handle for exact wall length editing. Tap directly on a wall segment to split it at that location.
                  </Text>
                ) : null}
                {renderDragConstraintControls()}
                {selectedEdgeMetrics ? (
                  <>
                    <InputField
                      label="Selected wall length (m)"
                      value={edgeLengthInput}
                      onChangeText={setEdgeLengthInput}
                      keyboardType="numeric"
                      helperText={`Wall ${selectedEdgeMetrics.edgeIndex + 1} · angle ${selectedEdgeMetrics.angleDegrees}°`}
                    />
                    <PrimaryButton label="Apply Exact Wall Length" onPress={applyExactEdgeLength} tone="secondary" />
                  </>
                ) : null}
                {selectedVertexMetrics ? (
                  <>
                    <Text style={styles.bodyText}>
                      Corner {selectedVertexMetrics.vertexIndex + 1} · X {selectedVertexMetrics.xMeters}m · Y {selectedVertexMetrics.yMeters}m · angle {selectedVertexMetrics.angleDegrees}°
                    </Text>
                    <View style={styles.verticalList}>
                      <InputField
                        label="Corner X (m)"
                        value={vertexXInput}
                        onChangeText={setVertexXInput}
                        keyboardType="numeric"
                        helperText="Horizontal plan coordinate"
                      />
                      <InputField
                        label="Corner Y (m)"
                        value={vertexYInput}
                        onChangeText={setVertexYInput}
                        keyboardType="numeric"
                        helperText="Vertical plan coordinate"
                      />
                    </View>
                    <PrimaryButton
                      label="Apply Corner Coordinates"
                      onPress={applyExactVertexCoordinates}
                      tone="secondary"
                    />
                  </>
                ) : null}
                {!selectedVertexMetrics ? (
                  <Text style={styles.inlineHint}>
                    Select a corner handle to edit its exact coordinates numerically.
                  </Text>
                ) : null}
                <StepControl
                  label="Doors"
                  value={`${room.doorCount}`}
                  onMinus={() => vm.updateRoom(room.id, { doorCount: Math.max(0, room.doorCount - 1) })}
                  onPlus={() => vm.updateRoom(room.id, { doorCount: room.doorCount + 1 })}
                />
                <StepControl
                  label="Windows"
                  value={`${room.windowCount}`}
                  onMinus={() => vm.updateRoom(room.id, { windowCount: Math.max(0, room.windowCount - 1) })}
                  onPlus={() => vm.updateRoom(room.id, { windowCount: room.windowCount + 1 })}
                />
                <PrimaryButton label="Jump to Materials" onPress={() => {
                  setViewMode("room");
                  setRoomTool("paint");
                }} tone="secondary" />
              </>
            ) : (
              <Text style={styles.inlineHint}>Select a room to inspect it.</Text>
            )}
          </StudioPanel>
        </>
      );
    }

    return (
      <>
        <StudioPanel title="Project Snapshot" subtitle="This replaces the old overview screen with a live model-first summary.">
          <View style={styles.metricGrid}>
            <View style={styles.metricBlock}>
              <Text style={styles.metricValue}>{project.rooms.length}</Text>
              <Text style={styles.metricLabel}>ROOMS</Text>
            </View>
            <View style={styles.metricBlock}>
              <Text style={styles.metricValue}>{objectCount}</Text>
              <Text style={styles.metricLabel}>OBJECTS</Text>
            </View>
            <View style={styles.metricBlock}>
              <Text style={styles.metricValue}>{project.status.replace("_", " ")}</Text>
              <Text style={styles.metricLabel}>STATUS</Text>
            </View>
          </View>
          <Text style={styles.bodyText}>{project.notes || "No project notes added yet."}</Text>
        </StudioPanel>

        {room ? (
          <StudioPanel title="Selected Room" subtitle="Selection is the center of the workflow, not a separate page.">
            <Text style={styles.bodyText}>
              {room.name} · {prettyLabel(room.type)} · {room.dimensions.area} sqm
            </Text>
            <View style={styles.inlineActions}>
              <PrimaryButton label="Edit Shell" onPress={() => setPlanTool("rooms")} tone="secondary" compact />
              <PrimaryButton label="Inspect" onPress={() => setPlanTool("inspect")} tone="ghost" compact />
              <PrimaryButton label="Design in 3D" onPress={openRoomView} compact />
            </View>
          </StudioPanel>
        ) : (
          <StudioPanel title="Start Modeling" subtitle="The app should always tell you the next useful move.">
            <Text style={styles.inlineHint}>
              Add a shell from the Shells tool or trace one with Draw to start building the project.
            </Text>
            <View style={styles.inlineActions}>
              <PrimaryButton label="Trace Room" onPress={() => setPlanTool("draw")} tone="secondary" compact />
              <PrimaryButton label="Use Shells" onPress={() => setPlanTool("shells")} tone="ghost" compact />
            </View>
          </StudioPanel>
        )}
      </>
    );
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
          <PrimaryButton
            label="Back to Plan"
            onPress={() => {
              setViewMode("plan");
              setPlanTool("draw");
            }}
          />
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
              <Text style={styles.metricValue}>{project.rooms.length}</Text>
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
                await services.exportService.exportProjectSummaryPdf(project);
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
                await services.exportService.exportSelectionsJson(project);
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
        <StudioPanel title="Room Camera" subtitle="A camera-first layout is the right mental model for a SketchUp-style room studio.">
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
            <PrimaryButton
              label="Back to Plan"
              onPress={() => {
                setViewMode("plan");
                setPlanTool("rooms");
              }}
              tone="secondary"
              compact
            />
            <PrimaryButton label="Add Furniture" onPress={() => setRoomTool("furnish")} tone="ghost" compact />
          </View>
        </StudioPanel>
      </>
    );
  };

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
          <Pressable
            onPress={() => router.replace(projectsRoute)}
            style={styles.navButton}
          >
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
            active={viewMode === "plan"}
            onPress={() => setViewMode("plan")}
          />
          <StudioModeButton
            label="3D Room"
            icon="cube-outline"
            active={viewMode === "room"}
            onPress={openRoomView}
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
              <Text style={styles.viewportEyebrow}>
                {viewMode === "plan" ? "MODELING STUDIO" : "ROOM DESIGNER"}
              </Text>
              <Text style={styles.viewportTitle}>
                {viewMode === "plan"
                  ? selectedPlanMeta.label
                  : room
                    ? room.name
                    : "No room selected"}
              </Text>
              <Text style={styles.viewportSubtitle}>
                {viewMode === "plan" ? selectedPlanMeta.hint : selectedRoomMeta.hint}
              </Text>
            </View>
            <View style={styles.viewportBadges}>
              <View style={styles.viewportBadge}>
                <Text style={styles.viewportBadgeText}>
                  {room ? `${room.dimensions.area} sqm` : "Start with a shell"}
                </Text>
              </View>
              <View style={styles.viewportBadge}>
                <Text style={styles.viewportBadgeText}>{project.status.replaceAll("_", " ")}</Text>
              </View>
            </View>
          </View>

          <View style={styles.viewportCanvas}>
            {viewMode === "plan" ? (
              <FloorPlanCanvas
                backgroundUri={project.floorPlan?.uri}
                rooms={project.rooms}
                selectedRoomId={vm.selectedRoomId}
                draftPoints={draftPoints}
                mode={
                  planTool === "draw"
                    ? "draw"
                    : planTool === "select" || planTool === "rooms" || planTool === "inspect"
                      ? "edit"
                      : "view"
                }
                dragConstraintMode={dragConstraintMode}
                onCanvasPress={(point) => {
                  if (planTool !== "draw") {
                    return;
                  }

                  setDraftPoints((current) => [...current, point]);
                }}
                onSelectRoom={(roomId) => {
                  vm.selectRoom(roomId);
                  if (planTool === "draw") {
                    handlePlanToolChange("inspect");
                  }
                }}
                onSelectVertex={(vertexIndex) => {
                  setSelectedPlanVertexIndex(vertexIndex ?? null);
                  if (vertexIndex !== undefined) {
                    setSelectedPlanEdgeIndex(null);
                  }
                }}
                onSelectEdge={(edgeIndex) => {
                  setSelectedPlanEdgeIndex(edgeIndex ?? null);
                  if (edgeIndex !== undefined) {
                    setSelectedPlanVertexIndex(null);
                  }
                }}
                onUpdateRoomPolygon={(roomId, polygonPoints) =>
                  vm.updateRoom(roomId, { polygonPoints })
                }
              />
            ) : room ? (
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
                <Text style={styles.roomEmptyBody}>Select or draw a room shell in 2D to activate the room studio.</Text>
              </View>
            )}
          </View>

          <View style={styles.viewportQuickActions}>
            {viewMode === "plan" ? (
              <>
                <Pressable onPress={() => handlePlanToolChange("draw")} style={styles.quickAction}>
                  <Ionicons name="create-outline" size={16} color={theme.colors.white} />
                  <Text style={styles.quickActionText}>Draw</Text>
                </Pressable>
                <Pressable onPress={() => handlePlanToolChange("shells")} style={styles.quickAction}>
                  <Ionicons name="square-outline" size={16} color={theme.colors.white} />
                  <Text style={styles.quickActionText}>Shells</Text>
                </Pressable>
                <Pressable onPress={openRoomView} style={styles.quickAction}>
                  <Ionicons name="cube-outline" size={16} color={theme.colors.white} />
                  <Text style={styles.quickActionText}>3D</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Pressable onPress={() => setRoomTool("furnish")} style={styles.quickAction}>
                  <Ionicons name="cube-outline" size={16} color={theme.colors.white} />
                  <Text style={styles.quickActionText}>Place</Text>
                </Pressable>
                <Pressable onPress={() => setRoomTool("paint")} style={styles.quickAction}>
                  <Ionicons name="color-palette-outline" size={16} color={theme.colors.white} />
                  <Text style={styles.quickActionText}>Paint</Text>
                </Pressable>
                <Pressable onPress={() => setViewMode("plan")} style={styles.quickAction}>
                  <Ionicons name="grid-outline" size={16} color={theme.colors.white} />
                  <Text style={styles.quickActionText}>Plan</Text>
                </Pressable>
              </>
            )}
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
              <Text style={styles.roomChipEmptyText}>Add a room shell to populate the outliner.</Text>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.dock}>
          {viewMode === "plan"
            ? (Object.entries(planToolMeta) as Array<[PlanTool, (typeof planToolMeta)[PlanTool]]>).map(
                ([key, value]) => (
                  <DockButton
                    key={key}
                    label={value.label}
                    icon={value.icon}
                    active={planTool === key}
                    onPress={() => handlePlanToolChange(key)}
                  />
                ),
              )
            : (Object.entries(roomToolMeta) as Array<[RoomTool, (typeof roomToolMeta)[RoomTool]]>).map(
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
          {viewMode === "plan" ? renderPlanPanel() : renderRoomPanel()}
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
    paddingHorizontal: theme.spacing.xl,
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
  sectionLabel: {
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: "700",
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
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    backgroundColor: theme.colors.white,
  },
  choiceChipActive: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  choiceChipLabel: {
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: "600",
  },
  choiceChipLabelActive: {
    color: theme.colors.white,
  },
  inlineActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
  verticalList: {
    gap: theme.spacing.sm,
  },
  libraryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surfaceSoft,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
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
  outlinerRow: {
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    backgroundColor: theme.colors.white,
    padding: theme.spacing.md,
    gap: 4,
  },
  outlinerRowActive: {
    borderColor: theme.colors.accent,
    backgroundColor: theme.colors.accentSurface,
  },
  outlinerTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: theme.spacing.sm,
  },
  outlinerTitle: {
    color: theme.colors.text,
    fontWeight: "700",
  },
  outlinerBadge: {
    color: theme.colors.accentDeep,
    backgroundColor: theme.colors.accentSurface,
    borderRadius: theme.radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
    overflow: "hidden",
    fontSize: 11,
    fontWeight: "700",
  },
  outlinerMeta: {
    color: theme.colors.textMuted,
    fontSize: 13,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing.md,
    paddingVertical: 8,
  },
  stepLabelWrap: {
    flex: 1,
    gap: 2,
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
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
  },
  metricGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
  metricBlock: {
    flex: 1,
    minWidth: 96,
    borderRadius: theme.radii.lg,
    backgroundColor: theme.colors.surfaceSoft,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    padding: theme.spacing.md,
    gap: 4,
  },
  metricValue: {
    color: theme.colors.text,
    fontSize: 24,
    fontFamily: theme.typography.headingFamily,
  },
  metricLabel: {
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },
  horizontalChoices: {
    flexDirection: "row",
    gap: theme.spacing.sm,
  },
  presetChoice: {
    width: 220,
    borderRadius: theme.radii.lg,
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    padding: theme.spacing.md,
    gap: 6,
  },
  presetChoiceActive: {
    backgroundColor: theme.colors.charcoal,
    borderColor: theme.colors.charcoal,
  },
  presetChoiceTitle: {
    color: theme.colors.text,
    fontSize: 16,
    fontFamily: theme.typography.headingFamily,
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
  swatchRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
  },
  swatchActive: {
    borderColor: theme.colors.charcoal,
    borderWidth: 3,
  },
  materialTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  materialDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.06)",
  },
});
