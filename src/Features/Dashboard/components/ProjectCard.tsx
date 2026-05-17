import { Link } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { AppCard } from "@/UI/components/AppCard";
import { StatusBadge } from "@/UI/components/StatusBadge";
import { theme } from "@/Core/Theme/theme";
import type { ProjectModel } from "@/Models/domain";
import {
  getRenderWorkflowDefinition,
  getRoomTypeLabel,
} from "@/Resources/Assets/renderWorkflows";
import { formatDateLabel } from "@/Utilities/date";

export const ProjectCard = ({ project }: { project: ProjectModel }) => {
  const workflow = getRenderWorkflowDefinition(project.workflow);
  const conceptCount = project.renderVariants?.length ?? 0;
  const previewUrl = project.renderVariants?.[0]?.thumbnailUrl ?? project.thumbnailUrl;

  return (
    <Link href={`/project/${project.id}`} asChild>
      <Pressable>
        <AppCard
          title={project.projectName}
          subtitle={`${workflow.title} · Updated ${formatDateLabel(project.updatedAt)}`}
          rightSlot={<StatusBadge status={project.status} />}
          tone="soft"
        >
          <View style={styles.row}>
            <View style={styles.thumbnail}>
              {previewUrl ? (
                <Image source={{ uri: previewUrl }} style={styles.image} />
              ) : (
                <Text style={styles.placeholderText}>No preview</Text>
              )}
            </View>
            <View style={styles.details}>
              <Text style={styles.notes} numberOfLines={3}>
                {project.notes || "No design brief added yet."}
              </Text>
              <View style={styles.metrics}>
                <Text style={styles.metricPill}>{project.rooms.length} room(s)</Text>
                <Text style={styles.metricPill}>{conceptCount} concept(s)</Text>
                <Text style={styles.metricPill}>{getRoomTypeLabel(project.targetRoomType)}</Text>
              </View>
            </View>
          </View>
        </AppCard>
      </Pressable>
    </Link>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: theme.spacing.md,
    alignItems: "stretch",
  },
  thumbnail: {
    width: 108,
    height: 108,
    borderRadius: theme.radii.md,
    overflow: "hidden",
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  placeholderText: {
    color: theme.colors.textMuted,
    fontSize: 12,
  },
  details: {
    flex: 1,
    gap: theme.spacing.sm,
  },
  notes: {
    color: theme.colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
  meta: {
    color: theme.colors.accentDeep,
    fontSize: 13,
    fontWeight: "600",
  },
  metrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.xs,
  },
  metricPill: {
    overflow: "hidden",
    color: theme.colors.accentDeep,
    backgroundColor: theme.colors.accentSurface,
    borderColor: theme.colors.cardBorderStrong,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radii.pill,
    fontSize: 12,
    fontWeight: "700",
  },
});
