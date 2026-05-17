import { router, type Href } from "expo-router";
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View } from "react-native";

import { AppCard } from "@/UI/components/AppCard";
import { AppScreen } from "@/UI/components/AppScreen";
import { PrimaryButton } from "@/UI/components/PrimaryButton";
import { SectionHeader } from "@/UI/components/SectionHeader";
import { theme } from "@/Core/Theme/theme";
import {
  createMockRenderVariants,
  getDeliverableLabel,
  getRenderWorkflowDefinition,
  getRoomTypeLabel,
  homeInteriorCapabilityCatalog,
} from "@/Resources/Assets/renderWorkflows";
import { stylePresets } from "@/Resources/Assets/stylePresets";
import { useProjectEditorViewModel } from "@/ViewModels/useProjectEditorViewModel";

const QuickRoute = ({
  title,
  subtitle,
  route,
}: {
  title: string;
  subtitle: string;
  route: Href;
}) => (
  <Pressable onPress={() => router.push(route)} style={styles.quickRoute}>
    <Text style={styles.quickRouteTitle}>{title}</Text>
    <Text style={styles.quickRouteSubtitle}>{subtitle}</Text>
  </Pressable>
);

export const ProjectLaunchpadScreen = () => {
  const vm = useProjectEditorViewModel();

  if (vm.isLoading) {
    return (
      <AppScreen>
        <SectionHeader
          eyebrow="Render Workspace"
          title="Loading Project"
          subtitle="Preparing the interior rendering workspace..."
        />
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={theme.colors.accent} />
        </View>
      </AppScreen>
    );
  }

  if (!vm.project) {
    return (
      <AppScreen>
        <SectionHeader
          eyebrow="Render Workspace"
          title="Project Not Found"
          subtitle="We couldn't load this workspace."
        />
      </AppScreen>
    );
  }

  const project = vm.project;
  const workflow = getRenderWorkflowDefinition(project.workflow);
  const preset = stylePresets.find((item) => item.id === project.stylePresetId) ?? stylePresets[0];
  const renderVariants = project.renderVariants ?? [];
  const previewUrl =
    renderVariants[0]?.thumbnailUrl ??
    (project.floorPlan?.mimeType.startsWith("image/") ? project.floorPlan.uri : undefined) ??
    project.thumbnailUrl;
  const designerRoute = {
    pathname: "/project/[id]/designer",
    params: { id: project.id },
  } satisfies Href;
  const roomsRoute = {
    pathname: "/project/[id]/rooms",
    params: { id: project.id },
  } satisfies Href;
  const materialsRoute = {
    pathname: "/project/[id]/materials",
    params: { id: project.id },
  } satisfies Href;
  const exportRoute = {
    pathname: "/project/[id]/export",
    params: { id: project.id },
  } satisfies Href;

  const generateConcepts = () => {
    const variants = createMockRenderVariants(project, 4);
    vm.setProjectMeta({
      renderVariants: variants,
      thumbnailUrl: variants[0]?.thumbnailUrl ?? project.thumbnailUrl,
      status: "in_progress",
    });
    Alert.alert(
      "Concept set ready",
      "Four interior concept variants have been added to this workspace.",
    );
  };

  return (
    <AppScreen>
      <SectionHeader
        eyebrow="Render Workspace"
        title={project.projectName}
        subtitle={project.notes || "Define the brief, generate concepts, then refine the plan and interiors room by room."}
      />

      <AppCard
        title={workflow.title}
        subtitle={`${getRoomTypeLabel(project.targetRoomType)} · ${preset.name} · ${project.propertyType}`}
        tone="hero"
      >
        {previewUrl ? <Image source={{ uri: previewUrl }} style={styles.heroImage} /> : null}

        <View style={styles.heroMeta}>
          <View style={styles.heroMetaCard}>
            <Text style={styles.heroMetaValue}>{renderVariants.length}</Text>
            <Text style={styles.heroMetaLabel}>Concepts</Text>
          </View>
          <View style={styles.heroMetaCard}>
            <Text style={styles.heroMetaValue}>{project.rooms.length}</Text>
            <Text style={styles.heroMetaLabel}>Rooms</Text>
          </View>
          <View style={styles.heroMetaCard}>
            <Text style={styles.heroMetaValue}>{project.deliverables?.length ?? 0}</Text>
            <Text style={styles.heroMetaLabel}>Outputs</Text>
          </View>
        </View>

        <View style={styles.heroActions}>
          <PrimaryButton label="Generate Concept Variants" onPress={generateConcepts} />
          <PrimaryButton
            label="Open Room Designer"
            onPress={() => router.push(designerRoute)}
            tone="secondary"
          />
        </View>
      </AppCard>

      <AppCard title="Workspace Summary" subtitle="Everything this project is targeting before detailed refinement begins.">
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Reference input</Text>
          <Text style={styles.summaryValue}>{project.floorPlan?.fileName ?? "Not attached yet"}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Workflow</Text>
          <Text style={styles.summaryValue}>{workflow.title}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Target space</Text>
          <Text style={styles.summaryValue}>{getRoomTypeLabel(project.targetRoomType)}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Style preset</Text>
          <Text style={styles.summaryValue}>{preset.name}</Text>
        </View>
      </AppCard>

      <AppCard title="Quick Modules" subtitle="Jump straight into the manual tools that support the render-first workflow.">
        <View style={styles.quickGrid}>
          <QuickRoute
            title="Floor Plan"
            subtitle="Block rooms, shell geometry, and review the spatial setup."
            route={roomsRoute}
          />
          <QuickRoute
            title="Room Designer"
            subtitle="Place furniture, orbit the room, and refine the 3D concept."
            route={designerRoute}
          />
          <QuickRoute
            title="Materials"
            subtitle="Apply presets, palettes, and material shifts room by room."
            route={materialsRoute}
          />
          <QuickRoute
            title="Export"
            subtitle="Package the project into summaries and portable selections."
            route={exportRoute}
          />
        </View>
      </AppCard>

      <AppCard title="Design Goals" subtitle="The intent this workspace is currently optimizing for.">
        <View style={styles.pillRow}>
          {(project.designGoals ?? []).map((goal) => (
            <View key={goal} style={styles.pill}>
              <Text style={styles.pillLabel}>{goal}</Text>
            </View>
          ))}
        </View>
      </AppCard>

      <AppCard title="Requested Deliverables" subtitle="Outputs that should be ready by the time the concept package is complete." tone="soft">
        <View style={styles.pillRow}>
          {(project.deliverables ?? []).map((deliverable) => (
            <View key={deliverable} style={styles.pill}>
              <Text style={styles.pillLabel}>{getDeliverableLabel(deliverable)}</Text>
            </View>
          ))}
        </View>
      </AppCard>

      <AppCard title="Concept Variants" subtitle="A lightweight mock render queue so each project feels like a full rendering workspace.">
        {renderVariants.length === 0 ? (
          <Text style={styles.emptyMessage}>
            No concept variants generated yet. Use the button above to create a first set of room concepts.
          </Text>
        ) : (
          renderVariants.map((variant) => (
            <View key={variant.id} style={styles.variantCard}>
              <Image source={{ uri: variant.thumbnailUrl }} style={styles.variantImage} />
              <View style={styles.variantBody}>
                <Text style={styles.variantTitle}>{variant.title}</Text>
                <Text style={styles.variantSummary}>{variant.promptSummary}</Text>
                <Text style={styles.variantMeta}>{variant.lightingMood}</Text>
              </View>
            </View>
          ))
        )}
      </AppCard>

      <AppCard title="Whole-Home Coverage" subtitle="The broader home interior spaces the app is positioned to support.">
        <View style={styles.coverageGrid}>
          {homeInteriorCapabilityCatalog.map((space) => (
            <View key={space.id} style={styles.coverageCard}>
              <Text style={styles.coverageTitle}>{space.title}</Text>
              <Text style={styles.coverageSummary}>{space.summary}</Text>
            </View>
          ))}
        </View>
      </AppCard>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  loadingState: {
    minHeight: 240,
    alignItems: "center",
    justifyContent: "center",
  },
  heroImage: {
    width: "100%",
    height: 220,
    borderRadius: theme.radii.md,
  },
  heroMeta: {
    flexDirection: "row",
    gap: theme.spacing.sm,
  },
  heroMetaCard: {
    flex: 1,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    backgroundColor: "rgba(255,255,255,0.08)",
    padding: theme.spacing.md,
    gap: 4,
  },
  heroMetaValue: {
    color: theme.colors.white,
    fontFamily: theme.typography.headingFamily,
    fontSize: 24,
  },
  heroMetaLabel: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  heroActions: {
    gap: theme.spacing.sm,
  },
  summaryRow: {
    gap: 4,
  },
  summaryLabel: {
    color: theme.colors.textSoft,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },
  summaryValue: {
    color: theme.colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
  quickGrid: {
    gap: theme.spacing.sm,
  },
  quickRoute: {
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    backgroundColor: "rgba(255,255,255,0.84)",
    padding: theme.spacing.md,
    gap: 6,
  },
  quickRouteTitle: {
    color: theme.colors.text,
    fontFamily: theme.typography.headingFamily,
    fontSize: 19,
  },
  quickRouteSubtitle: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    borderColor: theme.colors.cardBorderStrong,
    backgroundColor: theme.colors.accentSurface,
  },
  pillLabel: {
    color: theme.colors.accentDeep,
    fontSize: 13,
    fontWeight: "700",
  },
  emptyMessage: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 22,
  },
  variantCard: {
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.84)",
  },
  variantImage: {
    width: "100%",
    height: 170,
  },
  variantBody: {
    padding: theme.spacing.md,
    gap: 6,
  },
  variantTitle: {
    color: theme.colors.text,
    fontFamily: theme.typography.headingFamily,
    fontSize: 19,
  },
  variantSummary: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  variantMeta: {
    color: theme.colors.accentDeep,
    fontSize: 12,
    fontWeight: "700",
  },
  coverageGrid: {
    gap: theme.spacing.sm,
  },
  coverageCard: {
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    backgroundColor: "rgba(255,255,255,0.72)",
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
    fontSize: 13,
    lineHeight: 20,
  },
});
