import { useMemo } from "react";
import { PanResponder, StyleSheet, View } from "react-native";

import type { Point2D } from "@/Models/domain";

interface GestureHandleProps {
  center: Point2D;
  kind: "vertex" | "edge";
  active?: boolean;
  onGestureStart?: () => void;
  onGestureMove: (delta: { dx: number; dy: number }) => void;
  onGestureEnd?: () => void;
}

const HANDLE_SIZE = 32;
const HANDLE_HIT_SLOP = 16;

export const GestureHandle = ({
  center,
  kind,
  active = false,
  onGestureStart,
  onGestureMove,
  onGestureEnd,
}: GestureHandleProps) => {
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          onGestureStart?.();
        },
        onPanResponderMove: (_, gestureState) => {
          onGestureMove({
            dx: gestureState.dx,
            dy: gestureState.dy,
          });
        },
        onPanResponderRelease: () => {
          onGestureEnd?.();
        },
        onPanResponderTerminate: () => {
          onGestureEnd?.();
        },
      }),
    [onGestureEnd, onGestureMove, onGestureStart],
  );

  return (
    <View
      {...panResponder.panHandlers}
      hitSlop={{
        top: HANDLE_HIT_SLOP,
        right: HANDLE_HIT_SLOP,
        bottom: HANDLE_HIT_SLOP,
        left: HANDLE_HIT_SLOP,
      }}
      style={[
        styles.base,
        kind === "vertex" ? styles.vertexHandle : styles.edgeHandle,
        active && styles.activeHandle,
        {
          left: center.x - HANDLE_SIZE / 2,
          top: center.y - HANDLE_SIZE / 2,
        },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  base: {
    position: "absolute",
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    borderRadius: HANDLE_SIZE / 2,
    borderWidth: 2,
  },
  vertexHandle: {
    backgroundColor: "rgba(242, 198, 142, 0.94)",
    borderColor: "#FFF6E6",
  },
  edgeHandle: {
    backgroundColor: "rgba(111, 138, 178, 0.92)",
    borderColor: "rgba(255,255,255,0.92)",
  },
  activeHandle: {
    transform: [{ scale: 1.08 }],
    shadowColor: "#C28E52",
    shadowOpacity: 0.34,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 14,
    elevation: 8,
  },
});
