import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Image, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G, Line, Polygon, Polyline, Rect, Text as SvgText } from "react-native-svg";

import { theme } from "@/Core/Theme/theme";
import { GestureHandle } from "@/Features/FloorPlanEditor/components/GestureHandle";
import type { Point2D, RoomModel } from "@/Models/domain";
import {
  distanceBetweenPoints,
  edgeAngleDegrees,
  findNearestEdge,
  interiorAngleDegrees,
  midpoint,
  offsetEdgeParallel,
  polygonBounds,
  snapScalar,
} from "@/Utilities/geometry";

const CANVAS_WIDTH = 720;
const CANVAS_HEIGHT = 560;
const GRID_STEP = 40;
const SNAP_STEP = 20;
const SNAP_THRESHOLD = 12;
const ORTHOGONAL_ANGLE_THRESHOLD = 12;
const VERTEX_TAP_RADIUS = 24;

type FloorPlanCanvasMode = "view" | "draw" | "edit";
type DragConstraintMode = "free" | "lock_horizontal" | "lock_vertical" | "lock_angle";

interface FloorPlanCanvasProps {
  backgroundUri?: string;
  rooms: RoomModel[];
  selectedRoomId?: string;
  draftPoints: Point2D[];
  mode?: FloorPlanCanvasMode;
  dragConstraintMode?: DragConstraintMode;
  onCanvasPress: (point: Point2D) => void;
  onSelectRoom: (roomId: string) => void;
  onSelectVertex?: (vertexIndex?: number) => void;
  onSelectEdge?: (edgeIndex?: number) => void;
  onPreviewRoomPolygon?: (roomId: string, polygonPoints: Point2D[]) => void;
  onCommitRoomPolygon?: (roomId: string, polygonPoints: Point2D[]) => void;
  onUpdateRoomPolygon?: (roomId: string, polygonPoints: Point2D[]) => void;
}

interface SnapGuide {
  type: "vertical" | "horizontal" | "edge";
  value?: number;
  start?: Point2D;
  end?: Point2D;
}

interface MeasurementLabel {
  x: number;
  y: number;
  text: string;
}

interface ActiveDragState {
  kind: "vertex" | "edge";
  roomId: string;
  index: number;
}

interface PreviewState {
  roomId: string;
  polygonPoints: Point2D[];
}

const polygonToString = (points: Point2D[]) => points.map((point) => `${point.x},${point.y}`).join(" ");
const gridLines = Array.from({ length: CANVAS_WIDTH / GRID_STEP + 1 }, (_, index) => index * GRID_STEP);

const roomLabelPoint = (points: Point2D[]) => {
  const bounds = polygonBounds(points);

  return {
    x: bounds.minX + bounds.width / 2,
    y: bounds.minY + bounds.height / 2,
  };
};

const overlayTextByMode: Record<FloorPlanCanvasMode, string> = {
  view: "Select a room to inspect it",
  draw: "Tap the blueprint to trace a room polygon",
  edit: "Drag corners, pull walls, tap a wall to split it, or delete the selected corner",
};

const constraintLabelByMode: Record<DragConstraintMode, string | null> = {
  free: null,
  lock_horizontal: "Horizontal lock active",
  lock_vertical: "Vertical lock active",
  lock_angle: "Angle lock active",
};

const toMetersLabel = (distanceInCanvasUnits: number) => `${(distanceInCanvasUnits / 40).toFixed(2)}m`;

const arePolygonPointsEqual = (left: Point2D[], right: Point2D[]) =>
  left.length === right.length &&
  left.every(
    (point, index) =>
      Math.abs(point.x - right[index].x) < 0.01 && Math.abs(point.y - right[index].y) < 0.01,
  );

export const FloorPlanCanvas = ({
  backgroundUri,
  rooms,
  selectedRoomId,
  draftPoints,
  mode = "view",
  dragConstraintMode = "free",
  onCanvasPress,
  onSelectRoom,
  onSelectVertex,
  onSelectEdge,
  onPreviewRoomPolygon,
  onCommitRoomPolygon,
  onUpdateRoomPolygon,
}: FloorPlanCanvasProps) => {
  const [activeHandleKey, setActiveHandleKey] = useState<string | null>(null);
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);
  const [measurementLabels, setMeasurementLabels] = useState<MeasurementLabel[]>([]);
  const [selectedVertexIndex, setSelectedVertexIndex] = useState<number | null>(null);
  const [selectedEdgeIndex, setSelectedEdgeIndex] = useState<number | null>(null);
  const [previewState, setPreviewStateValue] = useState<PreviewState | null>(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });

  const activeDragRef = useRef<ActiveDragState | null>(null);
  const dragStartPointsRef = useRef<Point2D[] | null>(null);
  const previewStateRef = useRef<PreviewState | null>(null);
  const selectedRoomRef = useRef<RoomModel | null>(null);

  const setPreviewState = useCallback((nextState: PreviewState | null) => {
    previewStateRef.current = nextState;
    setPreviewStateValue(nextState);
  }, []);

  const displayedRooms = useMemo(
    () =>
      rooms.map((room) =>
        previewState?.roomId === room.id
          ? {
              ...room,
              polygonPoints: previewState.polygonPoints,
            }
          : room,
      ),
    [previewState, rooms],
  );

  const selectedRoom = useMemo(
    () => displayedRooms.find((room) => room.id === selectedRoomId) ?? null,
    [displayedRooms, selectedRoomId],
  );

  useEffect(() => {
    selectedRoomRef.current = selectedRoom;
  }, [selectedRoom]);

  useEffect(() => {
    if (!selectedRoomId) {
      setPreviewState(null);
      return;
    }

    setSelectedVertexIndex(null);
    setSelectedEdgeIndex(null);
    setMeasurementLabels([]);
    setSnapGuides([]);
    setActiveHandleKey(null);
    activeDragRef.current = null;
    dragStartPointsRef.current = null;
    setPreviewState(null);
    onSelectVertex?.(undefined);
    onSelectEdge?.(undefined);
  }, [onSelectEdge, onSelectVertex, selectedRoomId, setPreviewState]);

  useEffect(() => {
    if (!previewState) {
      return;
    }

    const committedRoom = rooms.find((room) => room.id === previewState.roomId);
    if (!committedRoom) {
      setPreviewState(null);
      return;
    }

    if (arePolygonPointsEqual(committedRoom.polygonPoints, previewState.polygonPoints)) {
      setPreviewState(null);
    }
  }, [previewState, rooms, setPreviewState]);

  const canvasMetrics = useMemo(() => {
    const availableWidth = stageSize.width || CANVAS_WIDTH;
    const availableHeight = stageSize.height || CANVAS_HEIGHT;
    const scale = Math.min(availableWidth / CANVAS_WIDTH, availableHeight / CANVAS_HEIGHT);
    const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;

    return {
      scale: safeScale,
      width: CANVAS_WIDTH * safeScale,
      height: CANVAS_HEIGHT * safeScale,
    };
  }, [stageSize.height, stageSize.width]);

  const overlayText =
    mode === "edit" && constraintLabelByMode[dragConstraintMode]
      ? `${overlayTextByMode[mode]} · ${constraintLabelByMode[dragConstraintMode]}`
      : overlayTextByMode[mode];

  const allSnapPoints = useMemo(
    () =>
      displayedRooms.flatMap((room) =>
        room.polygonPoints.map((point, index) => ({
          ...point,
          roomId: room.id,
          index,
        })),
      ),
    [displayedRooms],
  );

  const endDrag = useCallback(() => {
    const activeDrag = activeDragRef.current;
    const currentPreview = previewStateRef.current;

    if (activeDrag && currentPreview && currentPreview.roomId === activeDrag.roomId) {
      const commitHandler = onCommitRoomPolygon ?? onUpdateRoomPolygon;
      commitHandler?.(activeDrag.roomId, currentPreview.polygonPoints);
    }

    activeDragRef.current = null;
    dragStartPointsRef.current = null;
    setActiveHandleKey(null);
    setSnapGuides([]);
    setMeasurementLabels([]);
  }, [onCommitRoomPolygon, onUpdateRoomPolygon]);

  const beginDrag = useCallback(
    (kind: ActiveDragState["kind"], index: number) => {
      const activeRoom = selectedRoomRef.current;
      if (!activeRoom) {
        return;
      }

      activeDragRef.current = {
        kind,
        roomId: activeRoom.id,
        index,
      };
      dragStartPointsRef.current = activeRoom.polygonPoints;
      setActiveHandleKey(`${kind}-${activeRoom.id}-${index}`);
      if (kind === "vertex") {
        setSelectedVertexIndex(index);
        setSelectedEdgeIndex(null);
        onSelectVertex?.(index);
        onSelectEdge?.(undefined);
      } else {
        setSelectedEdgeIndex(index);
        setSelectedVertexIndex(null);
        onSelectEdge?.(index);
        onSelectVertex?.(undefined);
      }
    },
    [onSelectEdge, onSelectVertex],
  );

  const updateDuringDrag = useCallback(
    (delta: { dx: number; dy: number }) => {
      const activeDrag = activeDragRef.current;
      const startPoints = dragStartPointsRef.current;

      if (!activeDrag || !startPoints) {
        return;
      }

      const nextPoints = [...startPoints];
      const guides: SnapGuide[] = [];
      const labels: MeasurementLabel[] = [];
      const constrainedDelta =
        dragConstraintMode === "lock_horizontal"
          ? { dx: delta.dx, dy: 0 }
          : dragConstraintMode === "lock_vertical"
            ? { dx: 0, dy: delta.dy }
            : delta;

      if (activeDrag.kind === "vertex") {
        const sourcePoint = startPoints[activeDrag.index];
        const previousIndex = (activeDrag.index - 1 + startPoints.length) % startPoints.length;
        const nextIndex = (activeDrag.index + 1) % startPoints.length;
        const previousPoint = startPoints[previousIndex];
        const nextPoint = startPoints[nextIndex];
        const referencePoints = allSnapPoints.filter(
          (point) => !(point.roomId === activeDrag.roomId && point.index === activeDrag.index),
        );
        const rawTarget =
          dragConstraintMode === "lock_angle"
            ? (() => {
                const rawX = sourcePoint.x + delta.dx;
                const rawY = sourcePoint.y + delta.dy;
                const angle = Math.atan2(rawY - sourcePoint.y, rawX - sourcePoint.x);
                const distance = Math.hypot(rawX - sourcePoint.x, rawY - sourcePoint.y);
                const snappedAngle = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);

                return {
                  x: Number((sourcePoint.x + Math.cos(snappedAngle) * distance).toFixed(2)),
                  y: Number((sourcePoint.y + Math.sin(snappedAngle) * distance).toFixed(2)),
                };
              })()
            : {
                x: sourcePoint.x + constrainedDelta.dx,
                y: sourcePoint.y + constrainedDelta.dy,
              };
        const snappedX = snapScalar(
          rawTarget.x,
          [...referencePoints.map((point) => point.x), previousPoint.x, nextPoint.x],
          SNAP_STEP,
          SNAP_THRESHOLD,
        );
        const snappedY = snapScalar(
          rawTarget.y,
          [...referencePoints.map((point) => point.y), previousPoint.y, nextPoint.y],
          SNAP_STEP,
          SNAP_THRESHOLD,
        );

        const nextVertex = {
          x: snappedX.value,
          y: snappedY.value,
        };

        if (dragConstraintMode === "lock_horizontal") {
          nextVertex.y = sourcePoint.y;
        } else if (dragConstraintMode === "lock_vertical") {
          nextVertex.x = sourcePoint.x;
        } else {
          const orthogonalSuggestions: Array<{ axis: "x" | "y"; value: number; difference: number }> = [];

          [previousPoint, nextPoint].forEach((anchor) => {
            const angle = edgeAngleDegrees(anchor, nextVertex);
            const nearestOrthogonal = Math.round(angle / 90) * 90;
            const normalizedOrthogonal = nearestOrthogonal >= 360 ? nearestOrthogonal - 360 : nearestOrthogonal;
            const angleDifference = Math.min(
              Math.abs(angle - normalizedOrthogonal),
              360 - Math.abs(angle - normalizedOrthogonal),
            );

            if (angleDifference > ORTHOGONAL_ANGLE_THRESHOLD) {
              return;
            }

            if (normalizedOrthogonal % 180 === 0) {
              orthogonalSuggestions.push({
                axis: "y",
                value: anchor.y,
                difference: Math.abs(anchor.y - nextVertex.y),
              });
            } else {
              orthogonalSuggestions.push({
                axis: "x",
                value: anchor.x,
                difference: Math.abs(anchor.x - nextVertex.x),
              });
            }
          });

          const bestXAxisSuggestion = orthogonalSuggestions
            .filter((suggestion) => suggestion.axis === "x")
            .sort((left, right) => left.difference - right.difference)[0];
          const bestYAxisSuggestion = orthogonalSuggestions
            .filter((suggestion) => suggestion.axis === "y")
            .sort((left, right) => left.difference - right.difference)[0];

          if (bestXAxisSuggestion) {
            nextVertex.x = Number(bestXAxisSuggestion.value.toFixed(2));
            guides.push({
              type: "vertical",
              value: nextVertex.x,
            });
          }

          if (bestYAxisSuggestion) {
            nextVertex.y = Number(bestYAxisSuggestion.value.toFixed(2));
            guides.push({
              type: "horizontal",
              value: nextVertex.y,
            });
          }
        }

        nextPoints[activeDrag.index] = nextVertex;

        if (snappedX.snapped) {
          guides.push({
            type: "vertical",
            value: snappedX.value,
          });
        }
        if (snappedY.snapped) {
          guides.push({
            type: "horizontal",
            value: snappedY.value,
          });
        }

        labels.push(
          {
            ...midpoint(previousPoint, nextPoints[activeDrag.index]),
            text: toMetersLabel(distanceBetweenPoints(previousPoint, nextPoints[activeDrag.index])),
          },
          {
            ...midpoint(nextPoints[activeDrag.index], nextPoint),
            text: toMetersLabel(distanceBetweenPoints(nextPoints[activeDrag.index], nextPoint)),
          },
          {
            x: nextPoints[activeDrag.index].x + 54,
            y: nextPoints[activeDrag.index].y - 28,
            text: `Angle ${interiorAngleDegrees(previousPoint, nextPoints[activeDrag.index], nextPoint)}°`,
          },
        );
      } else {
        const tentativePoints = offsetEdgeParallel(
          startPoints,
          activeDrag.index,
          constrainedDelta.dx,
          constrainedDelta.dy,
        );
        const nextIndex = (activeDrag.index + 1) % tentativePoints.length;
        const edgeStart = startPoints[activeDrag.index];
        const edgeEnd = startPoints[nextIndex];
        const edgeWidth = Math.abs(edgeEnd.x - edgeStart.x);
        const edgeHeight = Math.abs(edgeEnd.y - edgeStart.y);
        const referencePoints = allSnapPoints.filter(
          (point) =>
            !(
              point.roomId === activeDrag.roomId &&
              (point.index === activeDrag.index || point.index === nextIndex)
            ),
        );

        let adjustedPoints = tentativePoints;

        if (edgeWidth >= edgeHeight * 1.35) {
          const snappedY = snapScalar(
            tentativePoints[activeDrag.index].y,
            referencePoints.map((point) => point.y),
            SNAP_STEP,
            SNAP_THRESHOLD,
          );
          const adjustment = snappedY.value - tentativePoints[activeDrag.index].y;
          adjustedPoints = tentativePoints.map((point, index) =>
            index === activeDrag.index || index === nextIndex
              ? {
                  x: point.x,
                  y: Number((point.y + adjustment).toFixed(2)),
                }
              : point,
          );

          if (snappedY.snapped) {
            guides.push({
              type: "horizontal",
              value: snappedY.value,
            });
          }
        } else if (edgeHeight > edgeWidth * 1.35) {
          const snappedX = snapScalar(
            tentativePoints[activeDrag.index].x,
            referencePoints.map((point) => point.x),
            SNAP_STEP,
            SNAP_THRESHOLD,
          );
          const adjustment = snappedX.value - tentativePoints[activeDrag.index].x;
          adjustedPoints = tentativePoints.map((point, index) =>
            index === activeDrag.index || index === nextIndex
              ? {
                  x: Number((point.x + adjustment).toFixed(2)),
                  y: point.y,
                }
              : point,
          );

          if (snappedX.snapped) {
            guides.push({
              type: "vertical",
              value: snappedX.value,
            });
          }
        }

        guides.push({
          type: "edge",
          start: adjustedPoints[activeDrag.index],
          end: adjustedPoints[nextIndex],
        });

        labels.push(
          {
            ...midpoint(adjustedPoints[activeDrag.index], adjustedPoints[nextIndex]),
            text: `Wall ${toMetersLabel(distanceBetweenPoints(adjustedPoints[activeDrag.index], adjustedPoints[nextIndex]))}`,
          },
          {
            x: midpoint(adjustedPoints[activeDrag.index], adjustedPoints[nextIndex]).x - 36,
            y: midpoint(adjustedPoints[activeDrag.index], adjustedPoints[nextIndex]).y - 24,
            text: `Angle ${edgeAngleDegrees(adjustedPoints[activeDrag.index], adjustedPoints[nextIndex])}°`,
          },
          {
            x: midpoint(adjustedPoints[activeDrag.index], adjustedPoints[nextIndex]).x + 34,
            y: midpoint(adjustedPoints[activeDrag.index], adjustedPoints[nextIndex]).y - 24,
            text: `Offset ${toMetersLabel(distanceBetweenPoints(startPoints[activeDrag.index], adjustedPoints[activeDrag.index]))}`,
          },
        );

        setPreviewState({
          roomId: activeDrag.roomId,
          polygonPoints: adjustedPoints,
        });
        onPreviewRoomPolygon?.(activeDrag.roomId, adjustedPoints);
        setSnapGuides(guides);
        setMeasurementLabels(labels);
        return;
      }

      setPreviewState({
        roomId: activeDrag.roomId,
        polygonPoints: nextPoints,
      });
      onPreviewRoomPolygon?.(activeDrag.roomId, nextPoints);
      setSnapGuides(guides);
      setMeasurementLabels(labels);
    },
    [allSnapPoints, dragConstraintMode, onPreviewRoomPolygon, setPreviewState],
  );

  const commitPolygonImmediately = useCallback(
    (roomId: string, polygonPoints: Point2D[]) => {
      setPreviewState(null);
      const commitHandler = onCommitRoomPolygon ?? onUpdateRoomPolygon;
      commitHandler?.(roomId, polygonPoints);
    },
    [onCommitRoomPolygon, onUpdateRoomPolygon, setPreviewState],
  );

  const deleteSelectedVertex = useCallback(() => {
    if (!selectedRoom || selectedVertexIndex === null) {
      return;
    }

    if (selectedRoom.polygonPoints.length <= 3) {
      Alert.alert("Cannot delete corner", "A room needs at least three corners to remain valid.");
      return;
    }

    const nextPoints = selectedRoom.polygonPoints.filter((_, index) => index !== selectedVertexIndex);
    commitPolygonImmediately(selectedRoom.id, nextPoints);
    setSelectedVertexIndex(null);
    onSelectVertex?.(undefined);
  }, [commitPolygonImmediately, onSelectVertex, selectedRoom, selectedVertexIndex]);

  const renderSelectedRoomHandles = () => {
    if (mode !== "edit" || !selectedRoom) {
      return null;
    }

    return (
      <View pointerEvents="box-none" style={StyleSheet.absoluteFillObject}>
        {selectedRoom.polygonPoints.map((point, index) => (
          <GestureHandle
            key={`vertex-${selectedRoom.id}-${index}`}
            center={{
              x: point.x * canvasMetrics.scale,
              y: point.y * canvasMetrics.scale,
            }}
            kind="vertex"
            active={
              activeHandleKey === `vertex-${selectedRoom.id}-${index}` ||
              selectedVertexIndex === index
            }
            onGestureStart={() => beginDrag("vertex", index)}
            onGestureMove={(delta) =>
              updateDuringDrag({
                dx: delta.dx / canvasMetrics.scale,
                dy: delta.dy / canvasMetrics.scale,
              })
            }
            onGestureEnd={endDrag}
          />
        ))}
        {selectedRoom.polygonPoints.map((point, index) => {
          const nextPoint = selectedRoom.polygonPoints[(index + 1) % selectedRoom.polygonPoints.length];
          const center = midpoint(point, nextPoint);

          return (
            <GestureHandle
              key={`edge-${selectedRoom.id}-${index}`}
              center={{
                x: center.x * canvasMetrics.scale,
                y: center.y * canvasMetrics.scale,
              }}
              kind="edge"
              active={
                activeHandleKey === `edge-${selectedRoom.id}-${index}` ||
                selectedEdgeIndex === index
              }
              onGestureStart={() => beginDrag("edge", index)}
              onGestureMove={(delta) =>
                updateDuringDrag({
                  dx: delta.dx / canvasMetrics.scale,
                  dy: delta.dy / canvasMetrics.scale,
                })
              }
              onGestureEnd={endDrag}
            />
          );
        })}
        {selectedVertexIndex !== null ? (
          <Pressable onPress={deleteSelectedVertex} style={styles.deleteBubble}>
            <Text style={styles.deleteBubbleText}>Delete Corner</Text>
          </Pressable>
        ) : null}
      </View>
    );
  };

  return (
    <View
      style={styles.wrapper}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setStageSize({
          width: Math.max(0, width - 4),
          height: Math.max(0, height - 4),
        });
      }}
    >
      <View
        style={[
          styles.canvasFrame,
          {
            width: canvasMetrics.width,
            height: canvasMetrics.height,
          },
        ]}
      >
        <Pressable
          onPress={(event) => {
            const tapPoint = {
              x: event.nativeEvent.locationX / canvasMetrics.scale,
              y: event.nativeEvent.locationY / canvasMetrics.scale,
            };

            if (mode === "draw") {
              onCanvasPress(tapPoint);
              return;
            }

            if (mode !== "edit" || !selectedRoom) {
              return;
            }

            const tappedVertexIndex = selectedRoom.polygonPoints.findIndex(
              (point) => distanceBetweenPoints(point, tapPoint) <= VERTEX_TAP_RADIUS,
            );

            if (tappedVertexIndex >= 0) {
              setSelectedVertexIndex(tappedVertexIndex);
              setSelectedEdgeIndex(null);
              onSelectVertex?.(tappedVertexIndex);
              onSelectEdge?.(undefined);
              return;
            }

            const nearestEdge = findNearestEdge(selectedRoom.polygonPoints, tapPoint);
            if (!nearestEdge) {
              return;
            }

            const insertionIndex = nearestEdge.edgeIndex + 1;
            const nextPoints = [...selectedRoom.polygonPoints];
            nextPoints.splice(insertionIndex, 0, nearestEdge.projectedPoint);
            commitPolygonImmediately(selectedRoom.id, nextPoints);
            setSelectedVertexIndex(insertionIndex);
            setSelectedEdgeIndex(null);
            onSelectVertex?.(insertionIndex);
            onSelectEdge?.(undefined);
          }}
          style={styles.pressable}
        >
          <View style={styles.blueprintBackground} />
          {backgroundUri ? <Image source={{ uri: backgroundUri }} style={styles.backgroundImage} /> : null}

          <Svg
            width={canvasMetrics.width}
            height={canvasMetrics.height}
            viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
          >
            <Rect x={0} y={0} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="transparent" />

            {gridLines.map((value) => (
              <Line
                key={`vertical-${value}`}
                x1={value}
                y1={0}
                x2={value}
                y2={CANVAS_HEIGHT}
                stroke={value % (GRID_STEP * 2) === 0 ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.05)"}
                strokeWidth={1}
              />
            ))}

            {gridLines.map((value) => (
              <Line
                key={`horizontal-${value}`}
                x1={0}
                y1={value}
                x2={CANVAS_WIDTH}
                y2={value}
                stroke={value % (GRID_STEP * 2) === 0 ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.05)"}
                strokeWidth={1}
              />
            ))}

            {snapGuides.map((guide, index) => {
              if (guide.type === "vertical") {
                return (
                  <Line
                    key={`guide-v-${index}`}
                    x1={guide.value ?? 0}
                    y1={0}
                    x2={guide.value ?? 0}
                    y2={CANVAS_HEIGHT}
                    stroke="rgba(244, 201, 142, 0.95)"
                    strokeDasharray="6 6"
                    strokeWidth={2}
                  />
                );
              }

              if (guide.type === "horizontal") {
                return (
                  <Line
                    key={`guide-h-${index}`}
                    x1={0}
                    y1={guide.value ?? 0}
                    x2={CANVAS_WIDTH}
                    y2={guide.value ?? 0}
                    stroke="rgba(244, 201, 142, 0.95)"
                    strokeDasharray="6 6"
                    strokeWidth={2}
                  />
                );
              }

              return (
                <Line
                  key={`guide-edge-${index}`}
                  x1={guide.start?.x ?? 0}
                  y1={guide.start?.y ?? 0}
                  x2={guide.end?.x ?? 0}
                  y2={guide.end?.y ?? 0}
                  stroke="rgba(111, 138, 178, 0.95)"
                  strokeDasharray="10 8"
                  strokeWidth={4}
                />
              );
            })}

            {measurementLabels.map((label, index) => {
              const width = Math.max(56, label.text.length * 7 + 16);
              return (
                <G key={`measurement-${index}`}>
                  <Rect
                    x={label.x - width / 2}
                    y={label.y - 18}
                    width={width}
                    height={22}
                    rx={8}
                    fill="rgba(12, 14, 18, 0.88)"
                    stroke="rgba(255,255,255,0.10)"
                  />
                  <SvgText
                    x={label.x}
                    y={label.y - 4}
                    fontSize={11}
                    fontWeight="700"
                    fill="rgba(255,255,255,0.9)"
                    textAnchor="middle"
                  >
                    {label.text}
                  </SvgText>
                </G>
              );
            })}

            {displayedRooms.map((room) => {
              const labelPoint = roomLabelPoint(room.polygonPoints);

              return (
                <G key={room.id}>
                  <Polygon
                    points={polygonToString(room.polygonPoints)}
                    fill={room.id === selectedRoomId ? "rgba(181,134,87,0.34)" : "rgba(133,151,174,0.14)"}
                    stroke={room.id === selectedRoomId ? "#D2A873" : "rgba(255,255,255,0.46)"}
                    strokeWidth={room.id === selectedRoomId ? 4 : 2}
                    onPress={() => onSelectRoom(room.id)}
                  />
                  <SvgText
                    x={labelPoint.x}
                    y={labelPoint.y}
                    fontSize={13}
                    fontWeight="700"
                    fill={room.id === selectedRoomId ? "#FFF8ED" : "rgba(255,255,255,0.84)"}
                    textAnchor="middle"
                  >
                    {room.name.toUpperCase()}
                  </SvgText>
                  <SvgText
                    x={labelPoint.x}
                    y={labelPoint.y + 16}
                    fontSize={10}
                    fill={room.id === selectedRoomId ? "rgba(255,248,237,0.84)" : "rgba(255,255,255,0.56)"}
                    textAnchor="middle"
                  >
                    {`${room.dimensions.area} SQM`}
                  </SvgText>
                </G>
              );
            })}

            {draftPoints.length > 0 ? (
              <Polyline
                points={polygonToString(draftPoints)}
                fill="none"
                stroke="#F4C98E"
                strokeDasharray="10 8"
                strokeWidth={3}
              />
            ) : null}

            {draftPoints.map((point, index) => (
              <Circle key={`${point.x}-${point.y}-${index}`} cx={point.x} cy={point.y} r={6} fill="#F4C98E" />
            ))}

            <Line
              x1={40}
              y1={CANVAS_HEIGHT - 36}
              x2={160}
              y2={CANVAS_HEIGHT - 36}
              stroke="rgba(255,255,255,0.72)"
              strokeWidth={3}
            />
            <Line
              x1={40}
              y1={CANVAS_HEIGHT - 42}
              x2={40}
              y2={CANVAS_HEIGHT - 30}
              stroke="rgba(255,255,255,0.72)"
              strokeWidth={2}
            />
            <Line
              x1={160}
              y1={CANVAS_HEIGHT - 42}
              x2={160}
              y2={CANVAS_HEIGHT - 30}
              stroke="rgba(255,255,255,0.72)"
              strokeWidth={2}
            />
            <SvgText x={100} y={CANVAS_HEIGHT - 44} fontSize={10} fill="rgba(255,255,255,0.76)" textAnchor="middle">
              SCALE GUIDE
            </SvgText>
          </Svg>

          {renderSelectedRoomHandles()}

          <View style={styles.modeOverlay}>
            <Text style={styles.modeOverlayText}>{overlayText}</Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  canvasFrame: {
    borderRadius: theme.radii.lg,
    overflow: "hidden",
    backgroundColor: "#101418",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  pressable: {
    flex: 1,
  },
  blueprintBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#12161B",
  },
  backgroundImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
    opacity: 0.12,
  },
  modeOverlay: {
    position: "absolute",
    right: 16,
    top: 16,
    borderRadius: theme.radii.pill,
    backgroundColor: "rgba(12,14,18,0.88)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  modeOverlayText: {
    color: "rgba(255,255,255,0.74)",
    fontSize: 12,
    fontWeight: "600",
  },
  deleteBubble: {
    position: "absolute",
    left: 16,
    top: 16,
    borderRadius: theme.radii.pill,
    backgroundColor: "rgba(161, 71, 62, 0.94)",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  deleteBubbleText: {
    color: theme.colors.white,
    fontSize: 12,
    fontWeight: "700",
  },
});
