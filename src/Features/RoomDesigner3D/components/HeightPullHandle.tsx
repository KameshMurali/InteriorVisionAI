import { useEffect, useMemo, useRef, useState } from "react";
import { PanResponder, StyleSheet, Text, View } from "react-native";

import { theme } from "@/Core/Theme/theme";

interface HeightPullHandleProps {
  value: number;
  min: number;
  max: number;
  label?: string;
  onPreviewChange?: (value: number) => void;
  onChangeEnd?: (value: number) => void;
}

const TRACK_HEIGHT = 220;

const clamp = (value: number, minimum: number, maximum: number) =>
  Math.min(maximum, Math.max(minimum, value));

export const HeightPullHandle = ({
  value,
  min,
  max,
  label = "Pull height",
  onPreviewChange,
  onChangeEnd,
}: HeightPullHandleProps) => {
  const startValueRef = useRef(value);
  const liveValueRef = useRef(value);
  const isDraggingRef = useRef(false);
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    if (isDraggingRef.current) {
      return;
    }

    setDisplayValue(value);
    liveValueRef.current = value;
  }, [value]);

  const normalized = (displayValue - min) / (max - min || 1);
  const handleOffset = TRACK_HEIGHT - normalized * TRACK_HEIGHT;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          isDraggingRef.current = true;
          startValueRef.current = value;
          liveValueRef.current = value;
        },
        onPanResponderMove: (_, gestureState) => {
          const nextValue = clamp(startValueRef.current - gestureState.dy / 80, min, max);
          const roundedValue = Number(nextValue.toFixed(2));
          liveValueRef.current = roundedValue;
          setDisplayValue(roundedValue);
          onPreviewChange?.(roundedValue);
        },
        onPanResponderRelease: () => {
          isDraggingRef.current = false;
          onChangeEnd?.(liveValueRef.current);
        },
        onPanResponderTerminate: () => {
          isDraggingRef.current = false;
          onChangeEnd?.(liveValueRef.current);
        },
      }),
    [max, min, onChangeEnd, onPreviewChange, value],
  );

  return (
    <View style={styles.wrapper}>
      <Text style={styles.eyebrow}>PUSH / PULL</Text>
      <Text style={styles.value}>{displayValue.toFixed(1)}m</Text>
      <Text style={styles.label}>{label}</Text>

      <View style={styles.track}>
        <View style={[styles.trackFill, { height: TRACK_HEIGHT - handleOffset }]} />
        <View
          {...panResponder.panHandlers}
          style={[styles.handle, { top: handleOffset - 18 }]}
        >
          <View style={styles.handleInner} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    right: 14,
    top: 18,
    width: 94,
    borderRadius: theme.radii.lg,
    backgroundColor: "rgba(18,20,25,0.88)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 12,
    paddingVertical: 12,
    alignItems: "center",
    gap: 4,
  },
  eyebrow: {
    color: "rgba(255,255,255,0.48)",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.1,
  },
  value: {
    color: theme.colors.white,
    fontSize: 22,
    fontFamily: theme.typography.headingFamily,
  },
  label: {
    color: "rgba(255,255,255,0.62)",
    fontSize: 11,
    textAlign: "center",
    lineHeight: 15,
    marginBottom: 6,
  },
  track: {
    width: 28,
    height: TRACK_HEIGHT,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    overflow: "visible",
    justifyContent: "flex-end",
  },
  trackFill: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 14,
    backgroundColor: "rgba(181,134,87,0.42)",
  },
  handle: {
    position: "absolute",
    left: -10,
    width: 48,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#E7C58E",
    borderWidth: 2,
    borderColor: "#FFF4DF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#A97745",
    shadowOpacity: 0.28,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 8,
  },
  handleInner: {
    width: 18,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#6B4A28",
  },
});
