import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { theme } from "@/Core/Theme/theme";
import { FloorPlanCanvas } from "@/Features/FloorPlanEditor/components/FloorPlanCanvas";
import type { Point2D, RoomType } from "@/Models/domain";
import { InputField } from "@/UI/components/InputField";
import { PrimaryButton } from "@/UI/components/PrimaryButton";
import { useProjectEditorViewModel } from "@/ViewModels/useProjectEditorViewModel";

import {
  ChoiceChip,
  HeaderButton,
  ToolPill,
  createTemplatePolygon,
  planToolMeta,
  prettyLabel,
  roomTypes,
  shellPresets,
  type PlanTool,
} from "./planStudioShared";

interface ProjectPlanStudioScreenProps {
  initialPlanTool?: Extract<PlanTool, "select" | "draw" | "shells">;
}

const MainStudioOverlay = ({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) => (
  <View style={styles.overlayCard}>
    <View style={styles.overlayHeader}>
      <Text style={styles.overlayTitle}>{title}</Text>
      <Text style={styles.overlaySubtitle}>{subtitle}</Text>
    </View>
    {children}
  </View>
);

export const ProjectPlanStudioScreen = ({
  initialPlanTool = "select",
}: ProjectPlanStudioScreenProps) => {
  const insets = useSafeAreaInsets();
  const vm = useProjectEditorViewModel();

  const [planTool, setPlanTool] = useState<Extract<PlanTool, "select" | "draw" | "shells">>(initialPlanTool);
  const [draftPoints, setDraftPoints] = useState<Point2D[]>([]);
  const [draftRoomName, setDraftRoomName] = useState("");
  const [draftRoomType, setDraftRoomType] = useState<RoomType>("living_room");
  const [selectedPlanVertexIndex, setSelectedPlanVertexIndex] = useState<number | null>(null);
  const [selectedPlanEdgeIndex, setSelectedPlanEdgeIndex] = useState<number | null>(null);

  const project = vm.project;
  const room = vm.selectedRoom;

  useEffect(() => {
    if (project?.rooms.length && !vm.selectedRoomId) {
      vm.selectRoom(project.rooms[0].id);
    }
  }, [project?.rooms, vm]);

  const openInspectScreen = useCallback(() => {
    if (!project) {
      return;
    }

    if (!vm.selectedRoomId && !project.rooms.length) {
      Alert.alert("No rooms yet", "Draw a room or add a shell before opening the inspector.");
      return;
    }

    router.push({
      pathname: "/project/[id]/plan-inspect",
      params: {
        id: project.id,
        ...(selectedPlanVertexIndex !== null ? { vertex: String(selectedPlanVertexIndex) } : {}),
        ...(selectedPlanEdgeIndex !== null ? { edge: String(selectedPlanEdgeIndex) } : {}),
      },
    });
  }, [project, selectedPlanEdgeIndex, selectedPlanVertexIndex, vm.selectedRoomId]);

  const openRoomsScreen = useCallback(() => {
    if (!project) {
      return;
    }

    if (!project.rooms.length) {
      Alert.alert("No rooms yet", "Draw a room or add a shell before opening room tools.");
      return;
    }

    router.push({
      pathname: "/project/[id]/plan-rooms",
      params: { id: project.id },
    });
  }, [project]);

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

  const saveDraftRoom = () => {
    if (!project) {
      return;
    }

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
    setPlanTool("select");
    router.push({
      pathname: "/project/[id]/plan-inspect",
      params: { id: project.id },
    });
  };

  const addShellPreset = (definition: { type: RoomType; title: string }) => {
    if (!project) {
      return;
    }

    const offset = project.rooms.length * 24;
    vm.addRoom({
      name: definition.title.replace(" Shell", ""),
      type: definition.type,
      polygonPoints: createTemplatePolygon(definition.type, offset),
    });
    setPlanTool("select");
    router.push({
      pathname: "/project/[id]/plan-rooms",
      params: { id: project.id },
    });
  };

  const renderSelectOverlay = () => (
    <MainStudioOverlay
      title={room ? room.name : "Select a room"}
      subtitle={
        room
          ? `${prettyLabel(room.type)} · ${room.dimensions.width}m x ${room.dimensions.length}m · ${room.dimensions.area} sqm`
          : "Tap a room shell to start editing, or switch to Draw or Shells to create one."
      }
    >
      <View style={styles.overlayActions}>
        <PrimaryButton label="Inspect" onPress={openInspectScreen} compact />
        <PrimaryButton label="Rooms" onPress={openRoomsScreen} tone="secondary" compact />
        <PrimaryButton label="Open 3D" onPress={openRoomDesigner} tone="ghost" compact />
      </View>
    </MainStudioOverlay>
  );

  const renderDrawOverlay = () => (
    <MainStudioOverlay
      title="Trace Room Shell"
      subtitle={
        draftPoints.length
          ? `${draftPoints.length} point${draftPoints.length === 1 ? "" : "s"} captured`
          : "Tap inside the plan to place corners for a new room."
      }
    >
      <InputField
        label="Room name"
        value={draftRoomName}
        onChangeText={setDraftRoomName}
        placeholder="Grand Living Room"
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {roomTypes.map((type) => (
          <ChoiceChip
            key={type}
            label={prettyLabel(type)}
            active={draftRoomType === type}
            onPress={() => setDraftRoomType(type)}
          />
        ))}
      </ScrollView>
      <View style={styles.overlayActions}>
        <PrimaryButton
          label="Undo"
          onPress={() => setDraftPoints((current) => current.slice(0, -1))}
          tone="secondary"
          compact
          disabled={!draftPoints.length}
        />
        <PrimaryButton
          label="Clear"
          onPress={() => setDraftPoints([])}
          tone="ghost"
          compact
          disabled={!draftPoints.length}
        />
        <PrimaryButton label="Save Room" onPress={saveDraftRoom} compact />
      </View>
    </MainStudioOverlay>
  );

  const renderShellOverlay = () => (
    <MainStudioOverlay
      title="Quick Shell Library"
      subtitle="Drop in a fast shell, then reshape it directly on the full-screen canvas."
    >
      <ScrollView style={styles.shellList} showsVerticalScrollIndicator={false}>
        {shellPresets.map((shell) => (
          <View key={shell.title} style={styles.shellRow}>
            <View style={styles.shellMeta}>
              <Text style={styles.shellTitle}>{shell.title}</Text>
              <Text style={styles.shellDescription}>{shell.description}</Text>
            </View>
            <PrimaryButton
              label="Add"
              onPress={() => addShellPreset(shell)}
              tone="secondary"
              compact
            />
          </View>
        ))}
      </ScrollView>
    </MainStudioOverlay>
  );

  const activeMeta = useMemo(() => planToolMeta[planTool], [planTool]);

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
          <Text style={styles.loadingTitle}>Opening plan studio</Text>
          <Text style={styles.loadingBody}>
            Recovering the project shell and warming up the phone-first editor.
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
            The plan studio could not load this project yet. Return to Projects and try again.
          </Text>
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
      <View style={styles.backgroundGlowTop} />
      <View style={styles.backgroundGlowBottom} />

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
            <Text style={styles.headerTitle}>{project.projectName}</Text>
            <Text style={styles.headerSubtitle}>
              {project.propertyType.toUpperCase()} · {vm.savedIndicator}
            </Text>
          </View>
          <HeaderButton icon="save-outline" onPress={() => vm.saveNow()} />
        </View>

        <View style={styles.toolRailShell}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.toolRailContent}>
            {(["select", "draw", "shells", "rooms", "inspect"] as PlanTool[]).map((key) => (
              <ToolPill
                key={key}
                label={planToolMeta[key].label}
                icon={planToolMeta[key].icon}
                active={planTool === key}
                onPress={() => {
                  if (key === "rooms") {
                    openRoomsScreen();
                    return;
                  }

                  if (key === "inspect") {
                    openInspectScreen();
                    return;
                  }

                  setPlanTool(key);
                }}
              />
            ))}
          </ScrollView>
        </View>

        <View style={styles.stage}>
          <View style={styles.stageMetaRow}>
            <View style={styles.stageLabelPill}>
              <Text style={styles.stageLabelText}>{activeMeta.label}</Text>
            </View>
            <View style={styles.stageStatRow}>
              <View style={styles.stageStatPill}>
                <Text style={styles.stageStatText}>
                  {room ? `${room.dimensions.area} sqm` : `${project.rooms.length} rooms`}
                </Text>
              </View>
              <View style={styles.stageStatPillMuted}>
                <Text style={styles.stageStatMutedText}>{project.status.replaceAll("_", " ")}</Text>
              </View>
            </View>
          </View>

          <Text style={styles.stageHint}>{activeMeta.hint}</Text>

          <View style={styles.canvasShell}>
            <FloorPlanCanvas
              backgroundUri={project.floorPlan?.uri}
              rooms={project.rooms}
              selectedRoomId={vm.selectedRoomId}
              draftPoints={draftPoints}
              mode={planTool === "draw" ? "draw" : "edit"}
              onCanvasPress={(point) => {
                if (planTool !== "draw") {
                  return;
                }

                setDraftPoints((current) => [...current, point]);
              }}
              onSelectRoom={(roomId) => {
                vm.selectRoom(roomId);
                if (planTool === "draw") {
                  setPlanTool("select");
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
              onCommitRoomPolygon={(roomId, polygonPoints) =>
                vm.updateRoom(roomId, { polygonPoints })
              }
            />

            <View style={styles.overlayDock}>
              {planTool === "draw"
                ? renderDrawOverlay()
                : planTool === "shells"
                  ? renderShellOverlay()
                  : renderSelectOverlay()}
            </View>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  toolRailShell: {
    minHeight: 54,
  },
  toolRailContent: {
    gap: theme.spacing.sm,
    paddingRight: theme.spacing.md,
  },
  stage: {
    flex: 1,
    backgroundColor: "rgba(27,24,21,0.96)",
    borderRadius: 32,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
    ...theme.shadows.hero,
  },
  stageMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing.sm,
  },
  stageLabelPill: {
    borderRadius: theme.radii.pill,
    backgroundColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  stageLabelText: {
    color: theme.colors.white,
    fontSize: 13,
    fontWeight: "700",
  },
  stageStatRow: {
    flexDirection: "row",
    gap: theme.spacing.xs,
  },
  stageStatPill: {
    borderRadius: theme.radii.pill,
    backgroundColor: "rgba(255,255,255,0.10)",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  stageStatText: {
    color: theme.colors.white,
    fontSize: 12,
    fontWeight: "700",
  },
  stageStatPillMuted: {
    borderRadius: theme.radii.pill,
    backgroundColor: "rgba(255,255,255,0.05)",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  stageStatMutedText: {
    color: "rgba(255,255,255,0.58)",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "capitalize",
  },
  stageHint: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 13,
    lineHeight: 18,
  },
  canvasShell: {
    flex: 1,
    position: "relative",
    minHeight: 0,
  },
  overlayDock: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 12,
  },
  overlayCard: {
    gap: theme.spacing.sm,
    borderRadius: 24,
    backgroundColor: "rgba(14,18,24,0.86)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    padding: theme.spacing.md,
  },
  overlayHeader: {
    gap: 4,
  },
  overlayTitle: {
    color: theme.colors.white,
    fontSize: 18,
    fontFamily: theme.typography.headingFamily,
  },
  overlaySubtitle: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 13,
    lineHeight: 18,
  },
  overlayActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
  chipRow: {
    gap: theme.spacing.xs,
    paddingRight: theme.spacing.md,
  },
  shellList: {
    maxHeight: 190,
  },
  shellRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.08)",
  },
  shellMeta: {
    flex: 1,
    gap: 4,
  },
  shellTitle: {
    color: theme.colors.white,
    fontSize: 14,
    fontWeight: "700",
  },
  shellDescription: {
    color: "rgba(255,255,255,0.66)",
    fontSize: 12,
    lineHeight: 18,
  },
});
