import { StyleSheet, Text, View } from "react-native";

import { AppScreen } from "@/UI/components/AppScreen";
import { InputField } from "@/UI/components/InputField";
import { SectionHeader } from "@/UI/components/SectionHeader";
import { LibraryCard } from "@/Features/FurnitureLibrary/components/LibraryCard";
import { MaterialCard } from "@/Features/MaterialLibrary/components/MaterialCard";
import { AppCard } from "@/UI/components/AppCard";
import { theme } from "@/Core/Theme/theme";
import { useLibraryViewModel } from "@/ViewModels/useLibraryViewModel";

export default function LibraryTab() {
  const vm = useLibraryViewModel();

  return (
    <AppScreen>
      <SectionHeader
        eyebrow="Looks & Assets"
        title="Styles, Modules & Materials"
        subtitle="Search the bundled render modes, style presets, furnishing concepts, and finish directions that support the new interior workflow."
      />

      <InputField
        label="Search Library"
        value={vm.query}
        onChangeText={vm.setQuery}
        placeholder="Virtual staging, marble, Japandi, office..."
      />

      <AppCard title="Render Modules" subtitle="Workflow directions modeled after fast AI interior rendering tools." tone="hero">
        {vm.workflows.map((workflow) => (
          <View key={workflow.id} style={styles.heroCard}>
            <View style={[styles.presetSwatch, { backgroundColor: workflow.accentColor }]} />
            <Text style={styles.heroTitle}>{workflow.title}</Text>
            <Text style={styles.heroBody}>{workflow.description}</Text>
            <Text style={styles.heroMeta}>{workflow.headline}</Text>
          </View>
        ))}
      </AppCard>

      <AppCard title="Home Interior Coverage" subtitle="Spaces the app is organized to support." tone="soft">
        {vm.capabilities.map((capability) => (
          <View key={capability.id} style={styles.capabilityCard}>
            <Text style={styles.capabilityTitle}>{capability.title}</Text>
            <Text style={styles.capabilityBody}>{capability.summary}</Text>
          </View>
        ))}
      </AppCard>

      <AppCard title="Style Presets" subtitle="Fast thematic directions for colors, materials, furniture tone, and lighting mood.">
        {vm.presets.map((preset) => (
          <View key={preset.id} style={styles.presetCard}>
            <View style={[styles.presetSwatch, { backgroundColor: preset.accentColor }]} />
            <Text style={styles.presetName}>{preset.name}</Text>
            <Text style={styles.presetDescription}>{preset.description}</Text>
            <Text style={styles.presetMeta}>Lighting mood: {preset.lightingMood}</Text>
          </View>
        ))}
      </AppCard>

      <AppCard title="Furniture Concepts" subtitle={`${vm.furniture.length} concept asset(s) available`}>
        {vm.furniture.map((item) => (
          <LibraryCard key={item.id} item={item} />
        ))}
      </AppCard>

      <AppCard title="Material Concepts" subtitle={`${vm.materials.length} finish option(s) available`} tone="soft">
        {vm.materials.map((item) => (
          <MaterialCard key={item.id} item={item} />
        ))}
      </AppCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    backgroundColor: "rgba(255,255,255,0.08)",
    padding: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  capabilityCard: {
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    backgroundColor: "rgba(255,255,255,0.72)",
    padding: theme.spacing.md,
    gap: 6,
  },
  capabilityTitle: {
    color: theme.colors.text,
    fontWeight: "700",
    fontSize: 15,
  },
  capabilityBody: {
    color: theme.colors.textMuted,
    lineHeight: 20,
    fontSize: 13,
  },
  presetCard: {
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
    backgroundColor: "rgba(255,255,255,0.84)",
    padding: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  presetSwatch: {
    width: 42,
    height: 42,
    borderRadius: 21,
    marginBottom: 4,
  },
  heroTitle: {
    color: theme.colors.white,
    fontFamily: theme.typography.headingFamily,
    fontSize: 20,
  },
  heroBody: {
    color: "rgba(255,255,255,0.72)",
    lineHeight: 20,
    fontSize: 13,
  },
  heroMeta: {
    color: "#E4C39B",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  presetName: {
    color: theme.colors.text,
    fontFamily: theme.typography.headingFamily,
    fontSize: 20,
  },
  presetDescription: {
    color: theme.colors.textMuted,
    lineHeight: 20,
    fontSize: 13,
  },
  presetMeta: {
    color: theme.colors.accentDeep,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
});
