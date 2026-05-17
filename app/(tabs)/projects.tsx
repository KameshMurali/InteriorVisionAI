import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppCard } from "@/UI/components/AppCard";
import { AppScreen } from "@/UI/components/AppScreen";
import { EmptyState } from "@/UI/components/EmptyState";
import { PrimaryButton } from "@/UI/components/PrimaryButton";
import { SectionHeader } from "@/UI/components/SectionHeader";
import { theme } from "@/Core/Theme/theme";
import { ProjectCard } from "@/Features/Dashboard/components/ProjectCard";
import {
  getRenderWorkflowDefinition,
  homeInteriorCapabilityCatalog,
  renderWorkflowCatalog,
} from "@/Resources/Assets/renderWorkflows";
import { useDashboardViewModel } from "@/ViewModels/useDashboardViewModel";

export default function ProjectsTab() {
  const { projects } = useDashboardViewModel();
  const latestProject = projects[0];
  const roomCount = projects.reduce((sum, project) => sum + project.rooms.length, 0);
  const renderCount = projects.reduce(
    (sum, project) => sum + (project.renderVariants?.length ?? 0),
    0,
  );

  return (
    <AppScreen>
      <SectionHeader
        eyebrow="AI Studio"
        title="Interior Rendering Studio"
        subtitle="Drive room redesigns, virtual staging, kitchen concepts, and whole-home styling from one dashboard."
      />

      <AppCard
        title={latestProject ? "Resume Your Latest Render Workflow" : "Start Your First Render Workflow"}
        subtitle={
          latestProject
            ? `${latestProject.projectName} is ready to continue with ${getRenderWorkflowDefinition(latestProject.workflow).title.toLowerCase()}.`
            : "Begin with a room photo, floor plan, or sketch, then move into a guided home interior concept flow."
        }
        tone="hero"
      >
        <View style={styles.metrics}>
          <View style={styles.metricTile}>
            <Text style={styles.metricValue}>{projects.length}</Text>
            <Text style={styles.metricLabel}>Projects</Text>
          </View>
          <View style={styles.metricTile}>
            <Text style={styles.metricValue}>{renderCount}</Text>
            <Text style={styles.metricLabel}>Concepts</Text>
          </View>
          <View style={styles.metricTile}>
            <Text style={styles.metricValue}>{roomCount}</Text>
            <Text style={styles.metricLabel}>Rooms</Text>
          </View>
        </View>

        <View style={styles.heroActions}>
          <PrimaryButton
            label={latestProject ? "Open Render Workspace" : "Create New Render"}
            onPress={() =>
              router.push(latestProject ? `/project/${latestProject.id}` : "/(tabs)/create")
            }
          />
          <PrimaryButton
            label="Start Another Project"
            onPress={() => router.push("/(tabs)/create")}
            tone="secondary"
          />
        </View>
      </AppCard>

      <AppCard
        title="Interior Design Modes"
        subtitle="The app is now structured around the same kind of fast, rendering-first interior workflow designers expect."
      >
        <View style={styles.workflowGrid}>
          {renderWorkflowCatalog.slice(0, 4).map((workflow) => (
            <Pressable
              key={workflow.id}
              onPress={() => router.push("/(tabs)/create")}
              style={styles.workflowCard}
            >
              <View
                style={[
                  styles.workflowAccent,
                  {
                    backgroundColor: workflow.accentColor,
                  },
                ]}
              />
              <Text style={styles.workflowTitle}>{workflow.title}</Text>
              <Text style={styles.workflowHeadline}>{workflow.headline}</Text>
            </Pressable>
          ))}
        </View>
      </AppCard>

      <AppCard title="Home Interior Coverage" subtitle="Core spaces supported inside the studio flow." tone="soft">
        <View style={styles.coverageGrid}>
          {homeInteriorCapabilityCatalog.map((space) => (
            <View key={space.id} style={styles.coverageCard}>
              <Text style={styles.coverageTitle}>{space.title}</Text>
              <Text style={styles.coverageSummary}>{space.summary}</Text>
            </View>
          ))}
        </View>
      </AppCard>

      {projects.length === 0 ? (
        <EmptyState
          title="No render projects yet"
          message="Your studio will show saved workflows, target rooms, and concept counts as soon as you create your first interior project."
        />
      ) : (
        projects.map((project) => <ProjectCard key={project.id} project={project} />)
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  metrics: {
    flexDirection: "row",
    gap: 12,
  },
  metricTile: {
    flex: 1,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    padding: 14,
    gap: 6,
  },
  metricValue: {
    color: theme.colors.white,
    fontSize: 28,
    fontFamily: theme.typography.headingFamily,
  },
  metricLabel: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  heroActions: {
    gap: theme.spacing.sm,
  },
  workflowGrid: {
    gap: theme.spacing.sm,
  },
  workflowCard: {
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    backgroundColor: "rgba(255,255,255,0.9)",
    padding: theme.spacing.md,
    gap: 8,
  },
  workflowAccent: {
    width: 48,
    height: 6,
    borderRadius: theme.radii.pill,
  },
  workflowTitle: {
    color: theme.colors.text,
    fontFamily: theme.typography.headingFamily,
    fontSize: 20,
  },
  workflowHeadline: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  coverageGrid: {
    gap: theme.spacing.sm,
  },
  coverageCard: {
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    backgroundColor: "rgba(255,255,255,0.74)",
    padding: theme.spacing.md,
    gap: 6,
  },
  coverageTitle: {
    color: theme.colors.text,
    fontWeight: "700",
    fontSize: 15,
  },
  coverageSummary: {
    color: theme.colors.textMuted,
    lineHeight: 20,
    fontSize: 13,
  },
});
