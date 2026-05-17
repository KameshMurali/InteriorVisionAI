import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { theme } from "@/Core/Theme/theme";
import type { RoomModel } from "@/Models/domain";
import { HeightPullHandle } from "@/Features/RoomDesigner3D/components/HeightPullHandle";
import { RoomScene } from "@/Features/RoomDesigner3D/components/RoomScene";

interface RoomViewportChromeProps {
  room: RoomModel;
  selectedObjectId?: string;
  orbitAngle: number;
  zoom: number;
  showCeiling: boolean;
  walkthroughMode: boolean;
  onSelectObject?: (objectId: string) => void;
  onCommitHeightChange: (value: number) => void;
}

export const RoomViewportChrome = memo(({
  room,
  selectedObjectId,
  orbitAngle,
  zoom,
  showCeiling,
  walkthroughMode,
  onSelectObject,
  onCommitHeightChange,
}: RoomViewportChromeProps) => {
  const [previewHeight, setPreviewHeight] = useState(room.wallHeight);

  useEffect(() => {
    setPreviewHeight(room.wallHeight);
  }, [room.id, room.wallHeight]);

  const previewRoom = useMemo(
    () =>
      previewHeight === room.wallHeight && previewHeight === room.ceilingHeight
        ? room
        : {
            ...room,
            wallHeight: previewHeight,
            ceilingHeight: previewHeight,
          },
    [previewHeight, room],
  );

  const handlePreviewChange = useCallback((value: number) => {
    setPreviewHeight(value);
  }, []);

  const handleChangeEnd = useCallback(
    (value: number) => {
      setPreviewHeight(value);
      if (Math.abs(value - room.wallHeight) < 0.01 && Math.abs(value - room.ceilingHeight) < 0.01) {
        return;
      }

      onCommitHeightChange(value);
    },
    [onCommitHeightChange, room.ceilingHeight, room.wallHeight],
  );

  return (
    <View style={styles.wrapper}>
      <RoomScene
        room={previewRoom}
        selectedObjectId={selectedObjectId}
        orbitAngle={orbitAngle}
        zoom={zoom}
        showCeiling={showCeiling}
        walkthroughMode={walkthroughMode}
        onSelectObject={onSelectObject}
      />
      <HeightPullHandle
        value={previewHeight}
        min={2.4}
        max={5}
        label="Drag to raise or lower the shell"
        onPreviewChange={handlePreviewChange}
        onChangeEnd={handleChangeEnd}
      />
      <View style={styles.footerHint}>
        <Text style={styles.footerHintText}>Drag the gold pull handle to adjust room height live.</Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  footerHint: {
    position: "absolute",
    left: 14,
    bottom: 14,
    maxWidth: 210,
    borderRadius: theme.radii.lg,
    backgroundColor: "rgba(18,20,25,0.84)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  footerHintText: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 11,
    lineHeight: 15,
  },
});
