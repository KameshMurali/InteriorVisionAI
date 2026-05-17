import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { Slot, usePathname, useRouter } from "expo-router";

import { useAuth } from "@/Core/Auth/AuthContext";
import { theme } from "@/Core/Theme/theme";

const AUTH_ROUTES = ["/login", "/register", "/forgot-password", "/onboarding"];

export const RouteGate = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { session, isHydrated, hasCompletedOnboarding } = useAuth();

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    const isAuthRoute = AUTH_ROUTES.includes(pathname);
    const isProjectRoute = pathname.startsWith("/project");

    if (!hasCompletedOnboarding && pathname !== "/onboarding") {
      router.replace("/onboarding");
      return;
    }

    if (!session && !isAuthRoute) {
      router.replace("/login");
      return;
    }

    if (session && isAuthRoute) {
      router.replace("/(tabs)/projects");
      return;
    }

    if (session && pathname === "/") {
      router.replace("/(tabs)/projects");
      return;
    }

    if (!session && isProjectRoute) {
      router.replace("/login");
    }
  }, [hasCompletedOnboarding, isHydrated, pathname, router, session]);

  if (!isHydrated) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.colors.background,
        }}
      >
        <ActivityIndicator color={theme.colors.accent} size="large" />
      </View>
    );
  }

  return <Slot />;
};
