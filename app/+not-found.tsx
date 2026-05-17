import { router } from "expo-router";
import { Text } from "react-native";

import { AppCard } from "@/UI/components/AppCard";
import { AppScreen } from "@/UI/components/AppScreen";
import { PrimaryButton } from "@/UI/components/PrimaryButton";
import { SectionHeader } from "@/UI/components/SectionHeader";

export default function NotFoundScreen() {
  return (
    <AppScreen>
      <SectionHeader
        title="Screen Not Found"
        subtitle="This route does not exist in the MVP yet. Let’s take you back to the dashboard."
      />
      <AppCard>
        <Text>The page you tried to open is missing or still planned for a later phase.</Text>
        <PrimaryButton label="Back to Projects" onPress={() => router.replace("/(tabs)/projects")} />
      </AppCard>
    </AppScreen>
  );
}
