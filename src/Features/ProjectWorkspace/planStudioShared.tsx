import { Ionicons } from "@expo/vector-icons";
import { type ComponentProps, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { theme } from "@/Core/Theme/theme";
import type { Point2D, RoomType } from "@/Models/domain";

export type IconName = ComponentProps<typeof Ionicons>["name"];
export type PlanTool = "select" | "draw" | "shells" | "rooms" | "inspect";
export type PlanDragConstraintMode = "free" | "lock_horizontal" | "lock_vertical" | "lock_angle";

export const roomTypes: RoomType[] = [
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

export const shellPresets: Array<{ type: RoomType; title: string; description: string }> = [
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

export const planToolMeta: Record<PlanTool, { label: string; icon: IconName; hint: string }> = {
  select: {
    label: "Select",
    icon: "scan-outline",
    hint: "Tap a room, then drag corners or walls directly on the plan.",
  },
  draw: {
    label: "Draw",
    icon: "create-outline",
    hint: "Trace a new room shell point by point on the canvas.",
  },
  shells: {
    label: "Shells",
    icon: "square-outline",
    hint: "Drop in quick room shells and refine them immediately.",
  },
  rooms: {
    label: "Rooms",
    icon: "albums-outline",
    hint: "Switch rooms and apply broad transforms without leaving the plan.",
  },
  inspect: {
    label: "Inspect",
    icon: "options-outline",
    hint: "Adjust exact lengths, corners, openings, and constraints.",
  },
};

export const dragConstraintModeMeta: Record<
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

export const prettyLabel = (value: string) => value.replaceAll("_", " ");
export const clamp = (value: number, minimum: number, maximum: number) =>
  Math.min(maximum, Math.max(minimum, value));
export const roundTo = (value: number, digits = 2) => Number(value.toFixed(digits));

export const createTemplatePolygon = (type: RoomType, offset: number): Point2D[] => {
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

export const HeaderButton = ({
  icon,
  onPress,
}: {
  icon: IconName;
  onPress: () => void;
}) => (
  <Pressable onPress={onPress} style={styles.headerButton}>
    <Ionicons name={icon} size={18} color={theme.colors.white} />
  </Pressable>
);

export const ToolPill = ({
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
  <Pressable onPress={onPress} style={[styles.toolPill, active && styles.toolPillActive]}>
    <Ionicons name={icon} size={15} color={active ? theme.colors.white : theme.colors.textMuted} />
    <Text style={[styles.toolPillLabel, active && styles.toolPillLabelActive]}>{label}</Text>
  </Pressable>
);

export const ChoiceChip = ({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) => (
  <Pressable onPress={onPress} style={[styles.choiceChip, active && styles.choiceChipActive]}>
    <Text style={[styles.choiceChipLabel, active && styles.choiceChipLabelActive]}>{label}</Text>
  </Pressable>
);

export const SectionCard = ({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) => (
  <View style={styles.sectionCard}>
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
    </View>
    {children}
  </View>
);

export const StepControl = ({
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
    <View style={styles.stepTextWrap}>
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

const styles = StyleSheet.create({
  headerButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  toolPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255,255,255,0.74)",
    borderRadius: theme.radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.56)",
  },
  toolPillActive: {
    backgroundColor: "rgba(27,24,21,0.94)",
    borderColor: "rgba(255,255,255,0.12)",
  },
  toolPillLabel: {
    color: theme.colors.textMuted,
    fontSize: 13,
    fontWeight: "700",
  },
  toolPillLabelActive: {
    color: theme.colors.white,
  },
  choiceChip: {
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    backgroundColor: "rgba(255,255,255,0.06)",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  choiceChipActive: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  choiceChipLabel: {
    color: theme.colors.textSoft,
    fontSize: 12,
    fontWeight: "700",
  },
  choiceChipLabelActive: {
    color: theme.colors.white,
  },
  sectionCard: {
    gap: theme.spacing.sm,
    borderRadius: theme.radii.lg,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: theme.spacing.md,
  },
  sectionHeader: {
    gap: 4,
  },
  sectionTitle: {
    color: theme.colors.white,
    fontSize: 15,
    fontWeight: "700",
  },
  sectionSubtitle: {
    color: "rgba(255,255,255,0.68)",
    fontSize: 13,
    lineHeight: 19,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  stepTextWrap: {
    flex: 1,
    gap: 4,
  },
  stepLabel: {
    color: theme.colors.white,
    fontSize: 14,
    fontWeight: "700",
  },
  stepValue: {
    color: "rgba(255,255,255,0.62)",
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
    backgroundColor: "rgba(255,255,255,0.9)",
  },
});
