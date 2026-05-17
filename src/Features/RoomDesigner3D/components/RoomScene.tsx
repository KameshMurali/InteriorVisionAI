import { memo, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Canvas } from "@react-three/fiber/native";
import { Color, DoubleSide } from "three";

import { theme } from "@/Core/Theme/theme";
import type { RoomModel } from "@/Models/domain";
import { materialCatalog } from "@/Resources/Textures/materialCatalog";
import { polygonBounds, scenePointFromCanvas } from "@/Utilities/geometry";

interface RoomSceneProps {
  room: RoomModel;
  selectedObjectId?: string;
  orbitAngle: number;
  zoom: number;
  showCeiling: boolean;
  walkthroughMode: boolean;
  onSelectObject?: (objectId: string) => void;
}

const primitiveGeometry = (primitive: RoomModel["objects"][number]["primitive"]) => {
  switch (primitive) {
    case "cylinder":
      return <cylinderGeometry args={[0.4, 0.4, 1, 24]} />;
    case "sphere":
      return <sphereGeometry args={[0.4, 24, 24]} />;
    case "plane":
      return <planeGeometry args={[1, 1]} />;
    case "box":
    default:
      return <boxGeometry args={[1, 1, 1]} />;
  }
};

export const RoomScene = memo(({
  room,
  selectedObjectId,
  orbitAngle,
  zoom,
  showCeiling,
  walkthroughMode,
  onSelectObject,
}: RoomSceneProps) => {
  const bounds = useMemo(() => polygonBounds(room.polygonPoints), [room.polygonPoints]);
  const floorWidth = Math.max(1, bounds.width / 40);
  const floorDepth = Math.max(1, bounds.height / 40);
  const cameraDistance = Math.max(4, 7 - zoom);
  const floorMaterial = materialCatalog.find((item) => item.id === room.floorMaterialId);
  const wallMaterial = materialCatalog.find((item) => item.id === room.wallMaterialId);
  const ceilingMaterial = materialCatalog.find((item) => item.id === room.ceilingMaterialId);
  const gridColor = useMemo(() => new Color("#46392C"), []);
  const gridAccentColor = useMemo(() => new Color("#2A2F35"), []);

  return (
    <View style={styles.wrapper}>
      <Canvas
        frameloop="demand"
        camera={{
          position: walkthroughMode
            ? [0, 1.65, 0.8]
            : [Math.cos(orbitAngle) * cameraDistance, 3.2, Math.sin(orbitAngle) * cameraDistance],
          fov: 50,
        }}
        style={styles.canvas}
      >
        <color attach="background" args={["#171A1F"]} />
        <fog attach="fog" args={["#171A1F", 8, 16]} />
        <ambientLight intensity={0.85} />
        <directionalLight position={[4, 8, 5]} intensity={1.2} />
        <spotLight position={[0, 6, 2]} intensity={1} angle={0.55} penumbra={0.5} />

        <gridHelper
          args={[Math.max(floorWidth, floorDepth) + 4, 18, gridColor, gridAccentColor]}
          position={[0, 0.01, 0]}
        />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[floorWidth, floorDepth]} />
          <meshStandardMaterial color={floorMaterial?.previewColor ?? room.floorColor} side={DoubleSide} roughness={0.72} />
        </mesh>

        {showCeiling ? (
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, room.ceilingHeight, 0]}>
            <planeGeometry args={[floorWidth, floorDepth]} />
            <meshStandardMaterial color={ceilingMaterial?.previewColor ?? room.ceilingColor} side={DoubleSide} roughness={0.9} />
          </mesh>
        ) : null}

        {room.polygonPoints.map((point, index) => {
          const nextPoint = room.polygonPoints[(index + 1) % room.polygonPoints.length];
          const current = scenePointFromCanvas(point, bounds);
          const next = scenePointFromCanvas(nextPoint, bounds);
          const dx = next.x - current.x;
          const dz = next.z - current.z;
          const length = Math.max(0.1, Math.sqrt(dx * dx + dz * dz));
          const angle = Math.atan2(dz, dx);

          return (
            <mesh
              key={`${point.x}-${point.y}-${index}`}
              position={[(current.x + next.x) / 2, room.wallHeight / 2, (current.z + next.z) / 2]}
              rotation={[0, -angle, 0]}
            >
              <boxGeometry args={[length, room.wallHeight, room.wallThickness]} />
              <meshStandardMaterial color={wallMaterial?.previewColor ?? room.wallColor} roughness={0.82} />
            </mesh>
          );
        })}

        {room.objects.map((item) => (
          <mesh
            key={item.id}
            position={[item.position.x, item.position.y, item.position.z]}
            rotation={[item.rotation.x, item.rotation.y, item.rotation.z]}
            scale={[item.scale.x * item.size.width, item.scale.y * item.size.height, item.scale.z * item.size.depth]}
            onClick={() => onSelectObject?.(item.id)}
          >
            {primitiveGeometry(item.primitive)}
            <meshStandardMaterial
              color={item.id === selectedObjectId ? theme.colors.accent : item.color}
              emissive={item.id === selectedObjectId ? "#8E6237" : "#000000"}
              emissiveIntensity={item.id === selectedObjectId ? 0.45 : 0}
              roughness={0.5}
            />
          </mesh>
        ))}
      </Canvas>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    minHeight: 320,
    borderRadius: theme.radii.lg,
    overflow: "hidden",
    backgroundColor: "#171A1F",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  canvas: {
    flex: 1,
  },
});
