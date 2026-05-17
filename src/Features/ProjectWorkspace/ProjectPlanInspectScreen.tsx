import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { theme } from "@/Core/Theme/theme";
import { FloorPlanCanvas } from "@/Features/FloorPlanEditor/components/FloorPlanCanvas";
import { InputField } from "@/UI/components/InputField";
import { PrimaryButton } from "@/UI/components/PrimaryButton";
import {
  distanceBetweenPoints,
  edgeAngleDegrees,
  interiorAngleDegrees,
  setEdgeLength,
} from "@/Utilities/geometry";
import { useProjectEditorViewModel } from "@/ViewModels/useProjectEditorViewModel";

import {
  ChoiceChip,
  HeaderButton,
  SectionCard,
  StepControl,
  dragConstraintModeMeta,
  prettyLabel,
  roundTo,
  type PlanDragConstraintMode,
} from "./planStudioShared";

const parseIndexParam = (value: string | string[] | undefined) => {
  const rawValue = Array.isArray(value) ? value[0] : value;
  if (!rawValue) {
    return null;
  }

  const parsed = Number(rawValue);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
};

export const ProjectPlanInspectScreen = () => {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ edge?: string | string[]; vertex?: string | string[] }>();
  const vm = useProjectEditorViewModel();
  const didHydrateInitialSelectionRef = useRef(false);

  const [selectedPlanVertexIndex, setSelectedPlanVertexIndex] = useState<number | null>(
    parseIndexParam(params.vertex),
  );
  const [selectedPlanEdgeIndex, setSelectedPlanEdgeIndex] = useState<number | null>(
    parseIndexParam(params.edge),
  );
  const [edgeLengthInput, setEdgeLengthInput] = useState("");
  const [vertexXInput, setVertexXInput] = useState("");
  const [vertexYInput, setVertexYInput] = useState("");
  const [dragConstraintMode, setDragConstraintMode] = useState<PlanDragConstraintMode>("free");

  const project = vm.project;
  const room = vm.selectedRoom;

  useEffect(() => {
    if (project?.rooms.length && !vm.selectedRoomId) {
      vm.selectRoom(project.rooms[0].id);
    }
  }, [project?.rooms, vm]);

  useEffect(() => {
    if (!didHydrateInitialSelectionRef.current) {
      setSelectedPlanVertexIndex(parseIndexParam(params.vertex));
      setSelectedPlanEdgeIndex(parseIndexParam(params.edge));
      didHydrateInitialSelectionRef.current = true;
    } else {
      setSelectedPlanVertexIndex(null);
      setSelectedPlanEdgeIndex(null);
    }
    setEdgeLengthInput("");
    setVertexXInput("");
    setVertexYInput("");
  }, [params.edge, params.vertex, room?.id]);

  const selectedEdgeMetrics = useMemo(() => {
    if (!room || selectedPlanEdgeIndex === null) {
      return null;
    }

    const nextIndex = (selectedPlanEdgeIndex + 1) % room.polygonPoints.length;
    const startPoint = room.polygonPoints[selectedPlanEdgeIndex];
    const endPoint = room.polygonPoints[nextIndex];

    return {
      edgeIndex: selectedPlanEdgeIndex,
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

  const openRoomDesigner = useCallback(() => {
    if (!project?.rooms.length) {
      Alert.alert("No rooms yet", "Draw or add a room shell in 2D before switching into the 3D room studio.");
      return;
    }

    router.replace({
      pathname: "/project/[id]/designer",
      params: { id: project.id },
    });
  }, [project]);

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

  const deleteSelectedCorner = () => {
    if (!room || selectedPlanVertexIndex === null) {
      Alert.alert("No corner selected", "Select a corner handle before deleting it.");
      return;
    }

    if (room.polygonPoints.length <= 3) {
      Alert.alert("Cannot delete corner", "A room needs at least three corners to remain valid.");
      return;
    }

    vm.updateRoom(room.id, {
      polygonPoints: room.polygonPoints.filter((_, index) => index !== selectedPlanVertexIndex),
    });
    setSelectedPlanVertexIndex(null);
    setVertexXInput("");
    setVertexYInput("");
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
          <Text style={styles.loadingTitle}>Opening inspect mode</Text>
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
          <Text style={styles.loadingTitle}>Project unavailable</Text>
          <PrimaryButton label="Back to Projects" onPress={() => router.replace("/(tabs)/projects")} />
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
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + 10,
            paddingBottom: Math.max(insets.bottom, 14),
          },
        ]}
      >
        <View style={styles.header}>
          <HeaderButton icon="arrow-back" onPress={() => router.back()} />
          <View style={styles.headerMeta}>
            <Text style={styles.headerTitle}>Inspect</Text>
            <Text style={styles.headerSubtitle}>
              {room ? `${room.name.toUpperCase()} · ${vm.savedIndicator}` : `PLAN GEOMETRY · ${vm.savedIndicator}`}
            </Text>
          </View>
          <HeaderButton icon="save-outline" onPress={() => vm.saveNow()} />
        </View>

        <View style={styles.canvasCard}>
          <View style={styles.canvasMetaRow}>
            <Text style={styles.canvasTitle}>Geometry Canvas</Text>
            <Text style={styles.canvasSubtitle}>
              Tap handles to target an exact wall or corner, then apply numeric changes below.
            </Text>
          </View>
          <View style={styles.canvasShell}>
            <FloorPlanCanvas
              backgroundUri={project.floorPlan?.uri}
              rooms={project.rooms}
              selectedRoomId={vm.selectedRoomId}
              draftPoints={[]}
              mode="edit"
              dragConstraintMode={dragConstraintMode}
              onCanvasPress={() => {}}
              onSelectRoom={(roomId) => vm.selectRoom(roomId)}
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
              onCommitRoomPolygon={(roomId, polygonPoints) =>
                vm.updateRoom(roomId, { polygonPoints })
              }
            />
          </View>
        </View>

        <ScrollView style={styles.panelScroll} showsVerticalScrollIndicator={false}>
          <SectionCard
            title={room ? room.name : "Select a room"}
            subtitle={
              room
                ? `${prettyLabel(room.type)} · ${room.dimensions.width}m x ${room.dimensions.length}m · ${room.dimensions.area} sqm`
                : "Tap a room on the plan to inspect its geometry."
            }
          >
            {room ? (
              <>
                <InputField
                  label="Room name"
                  value={room.name}
                  onChangeText={(value) => vm.updateRoom(room.id, { name: value })}
                />
                {selectedEdgeMetrics ? (
                  <InputField
                    label="Selected wall length (m)"
                    value={edgeLengthInput}
                    onChangeText={setEdgeLengthInput}
                    keyboardType="numeric"
                    helperText={`Wall ${selectedEdgeMetrics.edgeIndex + 1} · angle ${selectedEdgeMetrics.angleDegrees}°`}
                  />
                ) : null}
                {selectedVertexMetrics ? (
                  <>
                    <Text style={styles.helperText}>
                      Corner {selectedVertexMetrics.vertexIndex + 1} · X {selectedVertexMetrics.xMeters}m · Y {selectedVertexMetrics.yMeters}m · angle {selectedVertexMetrics.angleDegrees}°
                    </Text>
                    <InputField
                      label="Corner X (m)"
                      value={vertexXInput}
                      onChangeText={setVertexXInput}
                      keyboardType="numeric"
                    />
                    <InputField
                      label="Corner Y (m)"
                      value={vertexYInput}
                      onChangeText={setVertexYInput}
                      keyboardType="numeric"
                    />
                  </>
                ) : (
                  <Text style={styles.helperText}>
                    Tap or drag a wall handle for exact wall length editing. Tap a corner handle for exact coordinates.
                  </Text>
                )}
                <View style={styles.actionRow}>
                  {selectedEdgeMetrics ? (
                    <PrimaryButton label="Apply Wall Length" onPress={applyExactEdgeLength} tone="secondary" compact />
                  ) : null}
                  {selectedVertexMetrics ? (
                    <PrimaryButton label="Apply Corner" onPress={applyExactVertexCoordinates} tone="secondary" compact />
                  ) : null}
                  {selectedVertexMetrics ? (
                    <PrimaryButton label="Delete Corner" onPress={deleteSelectedCorner} tone="danger" compact />
                  ) : null}
                  <PrimaryButton label="Open 3D" onPress={openRoomDesigner} tone="ghost" compact />
                </View>
              </>
            ) : null}
          </SectionCard>

          <SectionCard title="Drag Constraint" subtitle={dragConstraintModeMeta[dragConstraintMode].hint}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {(Object.entries(dragConstraintModeMeta) as Array<
                [PlanDragConstraintMode, (typeof dragConstraintModeMeta)[PlanDragConstraintMode]]
              >).map(([modeKey, meta]) => (
                <ChoiceChip
                  key={modeKey}
                  label={meta.label}
                  active={dragConstraintMode === modeKey}
                  onPress={() => setDragConstraintMode(modeKey)}
                />
              ))}
            </ScrollView>
          </SectionCard>

          {room ? (
            <SectionCard title="Openings" subtitle="Adjust door and window counts for the selected room.">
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
            </SectionCard>
          ) : null}
        </ScrollView>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.md,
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
  header: {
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
  headerMeta: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    color: theme.colors.white,
    fontSize: 20,
    fontFamily: theme.typography.headingFamily,
  },
  headerSubtitle: {
    color: "rgba(255,255,255,0.64)",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  canvasCard: {
    backgroundColor: "rgba(27,24,21,0.96)",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
    minHeight: 330,
    ...theme.shadows.hero,
  },
  canvasMetaRow: {
    gap: 4,
  },
  canvasTitle: {
    color: theme.colors.white,
    fontSize: 18,
    fontFamily: theme.typography.headingFamily,
  },
  canvasSubtitle: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 13,
    lineHeight: 18,
  },
  canvasShell: {
    flex: 1,
    minHeight: 250,
  },
  panelScroll: {
    flex: 1,
  },
  chipRow: {
    gap: theme.spacing.xs,
    paddingRight: theme.spacing.md,
  },
  helperText: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 13,
    lineHeight: 19,
  },
  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
});
