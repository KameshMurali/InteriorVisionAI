import { useRouter, type Href } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { AppCard } from "@/UI/components/AppCard";
import { theme } from "@/Core/Theme/theme";
import type { ProjectModel } from "@/Models/domain";

const workspaceTabs = [
  { label: "Overview", path: "" },
  { label: "Floor Plan", path: "/floor-plan" },
  { label: "Rooms", path: "/rooms" },
  { label: "3D Design", path: "/designer" },
  { label: "Materials", path: "/materials" },
  { label: "Export", path: "/export" },
] as const;

export const WorkspaceHeader = ({
  project,
  currentPath,
  savedIndicator,
}: {
  project: ProjectModel;
  currentPath: string;
  savedIndicator: string;
}) => {
  const router = useRouter();

  return (
    <AppCard
      title={project.projectName}
      subtitle={`${project.propertyType.toUpperCase()} · ${savedIndicator}`}
      tone="hero"
    >
      <Text style={styles.notes}>{project.notes || "No project notes added yet."}</Text>
      <View style={styles.metaRow}>
        <View style={styles.metaTile}>
          <Text style={styles.metaLabel}>Rooms</Text>
          <Text style={styles.metaValue}>{project.rooms.length}</Text>
        </View>
        <View style={styles.metaTile}>
          <Text style={styles.metaLabel}>Current Focus</Text>
          <Text style={styles.metaValue}>{project.rooms.find((room) => room.id === project.recentRoomId)?.name ?? "Not set"}</Text>
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.tabs}>
          {workspaceTabs.map((tab) => {
            const currentHref = `/project/${project.id}${tab.path}`;
            const href =
              tab.path === ""
                ? ({ pathname: "/project/[id]", params: { id: project.id } } satisfies Href)
                : ({
                    pathname: `/project/[id]${tab.path}`,
                    params: { id: project.id },
                  } satisfies Href);
            const isActive =
              currentPath === currentHref || (tab.path === "" && currentPath === `/project/${project.id}`);

            return (
              <Pressable
                key={tab.label}
                onPress={() => router.push(href)}
                style={[styles.tab, isActive && styles.activeTab]}
              >
                <Text style={[styles.tabLabel, isActive && styles.activeTabLabel]}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  notes: {
    color: "rgba(255,255,255,0.74)",
    fontSize: 14,
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: "row",
    gap: theme.spacing.sm,
  },
  metaTile: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    gap: 6,
  },
  metaLabel: {
    color: "rgba(255,255,255,0.58)",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  metaValue: {
    color: theme.colors.white,
    fontSize: 15,
    fontWeight: "700",
  },
  tabs: {
    flexDirection: "row",
    gap: theme.spacing.sm,
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  activeTab: {
    backgroundColor: theme.colors.white,
    borderColor: theme.colors.white,
  },
  tabLabel: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 13,
    fontWeight: "600",
  },
  activeTabLabel: {
    color: theme.colors.charcoal,
  },
});
