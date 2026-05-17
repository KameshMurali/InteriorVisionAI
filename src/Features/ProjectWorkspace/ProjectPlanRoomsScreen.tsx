import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect } from "react";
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
import type { Point2D } from "@/Models/domain";
import { PrimaryButton } from "@/UI/components/PrimaryButton";
import { useProjectEditorViewModel } from "@/ViewModels/useProjectEditorViewModel";
import { rotatePolygon, scalePolygon, translatePolygon } from "@/Utilities/geometry";

import {
  HeaderButton,
  SectionCard,
  StepControl,
  clamp,
  prettyLabel,
  roundTo,
} from "./planStudioShared";

export const ProjectPlanRoomsScreen = () => {
  const insets = useSafeAreaInsets();
  const vm = useProjectEditorViewModel();

  const project = vm.project;
  const room = vm.selectedRoom;

  useEffect(() => {
    if (project?.rooms.length && !vm.selectedRoomId) {
      vm.selectRoom(project.rooms[0].id);
    }
  }, [project?.rooms, vm]);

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

  const updateSelectedRoomPolygon = (transformer: (current: Point2D[]) => Point2D[]) => {
    if (!room) {
      return;
    }

    vm.updateRoom(room.id, {
      polygonPoints: transformer(room.polygonPoints),
    });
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
          <Text style={styles.loadingTitle}>Opening room tools</Text>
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
            <Text style={styles.headerTitle}>Rooms</Text>
            <Text style={styles.headerSubtitle}>
              {project.rooms.length} room{project.rooms.length === 1 ? "" : "s"} · {vm.savedIndicator}
            </Text>
          </View>
          <HeaderButton icon="save-outline" onPress={() => vm.saveNow()} />
        </View>

        <View style={styles.canvasCard}>
          <View style={styles.canvasMetaRow}>
            <Text style={styles.canvasTitle}>{room ? room.name : "Room canvas"}</Text>
            <Text style={styles.canvasSubtitle}>
              Switch rooms below, then drag on the canvas or use transform steps for deliberate changes.
            </Text>
          </View>
          <View style={styles.canvasShell}>
            <FloorPlanCanvas
              backgroundUri={project.floorPlan?.uri}
              rooms={project.rooms}
              selectedRoomId={vm.selectedRoomId}
              draftPoints={[]}
              mode="edit"
              onCanvasPress={() => {}}
              onSelectRoom={(roomId) => vm.selectRoom(roomId)}
              onCommitRoomPolygon={(roomId, polygonPoints) =>
                vm.updateRoom(roomId, { polygonPoints })
              }
            />
          </View>
        </View>

        <ScrollView style={styles.panelScroll} showsVerticalScrollIndicator={false}>
          <SectionCard title="Room List" subtitle="Choose the room you want to transform or hand off to 3D.">
            <View style={styles.roomList}>
              {project.rooms.map((item) => (
                <PrimaryButton
                  key={item.id}
                  label={`${item.name} · ${item.dimensions.area} sqm`}
                  onPress={() => vm.selectRoom(item.id)}
                  tone={vm.selectedRoomId === item.id ? "primary" : "ghost"}
                  compact
                />
              ))}
            </View>
          </SectionCard>

          {room ? (
            <>
              <SectionCard
                title="Selected Room"
                subtitle={`${prettyLabel(room.type)} · ${room.dimensions.width}m x ${room.dimensions.length}m · ${room.dimensions.area} sqm`}
              >
                <View style={styles.actionRow}>
                  <PrimaryButton
                    label="Inspect"
                    onPress={() =>
                      router.push({
                        pathname: "/project/[id]/plan-inspect",
                        params: { id: project.id },
                      })
                    }
                    tone="secondary"
                    compact
                  />
                  <PrimaryButton label="Open 3D" onPress={openRoomDesigner} tone="ghost" compact />
                </View>
              </SectionCard>

              <SectionCard title="Shell Transforms" subtitle="Apply broad spatial edits without leaving the phone-first editor.">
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
                  onMinus={() =>
                    vm.updateRoom(room.id, {
                      wallHeight: clamp(roundTo(room.wallHeight - 0.2, 1), 2.4, 5),
                    })
                  }
                  onPlus={() =>
                    vm.updateRoom(room.id, {
                      wallHeight: clamp(roundTo(room.wallHeight + 0.2, 1), 2.4, 5),
                    })
                  }
                />
                <StepControl
                  label="Wall Thickness"
                  value={`${room.wallThickness.toFixed(2)} m`}
                  onMinus={() =>
                    vm.updateRoom(room.id, {
                      wallThickness: clamp(roundTo(room.wallThickness - 0.02), 0.1, 0.4),
                    })
                  }
                  onPlus={() =>
                    vm.updateRoom(room.id, {
                      wallThickness: clamp(roundTo(room.wallThickness + 0.02), 0.1, 0.4),
                    })
                  }
                />
              </SectionCard>

              <View style={styles.actionRow}>
                <PrimaryButton label="Duplicate Room" onPress={() => vm.duplicateRoom(room.id)} tone="secondary" compact />
                <PrimaryButton label="Delete Room" onPress={() => vm.deleteRoom(room.id)} tone="danger" compact />
              </View>
            </>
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
  roomList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
});
