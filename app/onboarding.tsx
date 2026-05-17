import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { AppCard } from "@/UI/components/AppCard";
import { AppScreen } from "@/UI/components/AppScreen";
import { PrimaryButton } from "@/UI/components/PrimaryButton";
import { SectionHeader } from "@/UI/components/SectionHeader";
import { useAuth } from "@/Core/Auth/AuthContext";
import { theme } from "@/Core/Theme/theme";

const highlights = [
  "Upload room photos, floor plans, PDFs, camera captures, or hand sketches as reference inputs.",
  "Start with AI-first workflows like room redesign, virtual staging, kitchen concepting, or whole-home direction.",
  "Refine rooms manually with floor plans, furniture, materials, and exports inside the same project workspace.",
];

export default function OnboardingScreen() {
  const { completeOnboarding } = useAuth();

  return (
    <AppScreen>
      <SectionHeader
        title="InteriorVision Render Studio"
        subtitle="An AI-first interior design workflow for homeowners, designers, and property teams who need polished concepts fast."
      />

      <AppCard title="What This App Does" subtitle="A render-first workflow with manual design tools built in.">
        {highlights.map((item) => (
          <View key={item} style={styles.highlight}>
            <View style={styles.dot} />
            <Text style={styles.highlightText}>{item}</Text>
          </View>
        ))}
      </AppCard>

      <AppCard title="Home Interior Capability" subtitle="Built to cover the rooms clients care about most.">
        <Text style={styles.description}>
          Create living room, bedroom, kitchen, bathroom, dining, office, and custom-space concepts from one place.
          You can define the brief, choose the style direction, generate concept variants, and keep refining the plan,
          furniture, finishes, and exports inside the same app.
        </Text>
      </AppCard>

      <PrimaryButton
        label="Launch The Studio"
        onPress={async () => {
          await completeOnboarding();
          router.replace("/login");
        }}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  highlight: {
    flexDirection: "row",
    gap: theme.spacing.sm,
    alignItems: "flex-start",
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.accent,
    marginTop: 6,
  },
  highlightText: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
  description: {
    color: theme.colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
});
