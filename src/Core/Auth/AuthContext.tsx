import AsyncStorage from "@react-native-async-storage/async-storage";
import type { PropsWithChildren } from "react";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

import type { AuthSession, UserProfile } from "@/Models/domain";
import { services } from "@/Services";
import { useIsMountedRef } from "@/Core/Hooks/useIsMountedRef";

const ONBOARDING_KEY = "ivai.onboarding.complete";

interface AuthContextValue {
  session: AuthSession | null;
  isHydrated: boolean;
  hasCompletedOnboarding: boolean;
  signIn: (input: { email: string; password: string }) => Promise<void>;
  signUp: (input: { name: string; email: string; password: string }) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateProfile: (input: Partial<Pick<UserProfile, "name" | "avatarUrl">>) => Promise<void>;
  completeOnboarding: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: PropsWithChildren) => {
  const isMountedRef = useIsMountedRef();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const [nextSession, onboardingFlag] = await Promise.all([
          services.authService.getCurrentSession(),
          AsyncStorage.getItem(ONBOARDING_KEY),
        ]);
        if (!isMountedRef.current) {
          return;
        }

        setSession(nextSession);
        setHasCompletedOnboarding(onboardingFlag === "true");
      } finally {
        if (isMountedRef.current) {
          setIsHydrated(true);
        }
      }
    };

    bootstrap();
  }, [isMountedRef]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isHydrated,
      hasCompletedOnboarding,
      signIn: async (input) => {
        const nextSession = await services.authService.signIn(input);
        if (isMountedRef.current) {
          setSession(nextSession);
        }
      },
      signUp: async (input) => {
        const nextSession = await services.authService.signUp(input);
        if (isMountedRef.current) {
          setSession(nextSession);
        }
      },
      signOut: async () => {
        await services.authService.signOut();
        if (isMountedRef.current) {
          setSession(null);
        }
      },
      resetPassword: (email) => services.authService.resetPassword(email),
      updateProfile: async (input) => {
        const user = await services.authService.updateProfile(input);
        if (isMountedRef.current) {
          setSession((current) =>
            current
              ? {
                  ...current,
                  user,
                }
              : null,
          );
        }
      },
      completeOnboarding: async () => {
        await AsyncStorage.setItem(ONBOARDING_KEY, "true");
        if (isMountedRef.current) {
          setHasCompletedOnboarding(true);
        }
      },
    }),
    [hasCompletedOnboarding, isHydrated, isMountedRef, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return value;
};
