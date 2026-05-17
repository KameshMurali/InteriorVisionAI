import { StyleSheet, Text, View } from "react-native";

import { theme } from "@/Core/Theme/theme";
import type { ProjectStatus } from "@/Models/domain";

const toneMap: Record<ProjectStatus, { bg: string; fg: string }> = {
  draft: { bg: "#F6E8D6", fg: "#8A623A" },
  in_progress: { bg: "#E6EFEA", fg: "#356B53" },
  completed: { bg: "#E7EAF4", fg: "#4E6289" },
};

export const StatusBadge = ({ status }: { status: ProjectStatus }) => (
  <View style={[styles.badge, { backgroundColor: toneMap[status].bg }]}>
    <Text style={[styles.label, { color: toneMap[status].fg }]}>
      {status.replace("_", " ").toUpperCase()}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    borderRadius: theme.radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
});
