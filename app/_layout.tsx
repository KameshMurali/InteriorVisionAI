import { StatusBar } from "expo-status-bar";

import { RouteGate } from "@/Core/Navigation/RouteGate";
import { AppProviders } from "@/Core/Providers/AppProviders";

export default function RootLayout() {
  return (
    <AppProviders>
      <StatusBar style="dark" />
      <RouteGate />
    </AppProviders>
  );
}
