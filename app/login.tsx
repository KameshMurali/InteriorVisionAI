import { Link } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";

import { AppCard } from "@/UI/components/AppCard";
import { AppScreen } from "@/UI/components/AppScreen";
import { InputField } from "@/UI/components/InputField";
import { PrimaryButton } from "@/UI/components/PrimaryButton";
import { SectionHeader } from "@/UI/components/SectionHeader";
import { useAuth } from "@/Core/Auth/AuthContext";
import { useIsMountedRef } from "@/Core/Hooks/useIsMountedRef";
import { theme } from "@/Core/Theme/theme";
import { validateEmail, validatePassword } from "@/Utilities/validation";

export default function LoginScreen() {
  const { signIn } = useAuth();
  const isMountedRef = useIsMountedRef();
  const [email, setEmail] = useState("demo@interiorvision.ai");
  const [password, setPassword] = useState("password123");
  const [loading, setLoading] = useState(false);

  return (
    <AppScreen>
      <SectionHeader
        eyebrow="Client Portal"
        title="Welcome Back"
        subtitle="Sign in to continue your interior concepts, material selections, and room-by-room 3D work."
      />

      <AppCard title="Account Login" subtitle="Mock mode includes a seeded demo account for fast testing." tone="hero">
        <InputField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
        <InputField
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          helperText="Demo: demo@interiorvision.ai / password123"
        />
        <PrimaryButton
          label="Login"
          loading={loading}
          onPress={async () => {
            try {
              if (!validateEmail(email)) {
                throw new Error("Please enter a valid email address.");
              }
              if (!validatePassword(password)) {
                throw new Error("Password must be at least 6 characters.");
              }
              setLoading(true);
              await signIn({ email, password });
            } catch (error) {
              Alert.alert("Login failed", error instanceof Error ? error.message : "Please try again.");
            } finally {
              if (isMountedRef.current) {
                setLoading(false);
              }
            }
          }}
        />
      </AppCard>

      <View style={styles.links}>
        <Link href="/register" style={styles.link}>
          Create account
        </Link>
        <Link href="/forgot-password" style={styles.link}>
          Forgot password
        </Link>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  links: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 4,
  },
  link: {
    color: theme.colors.accentDeep,
    fontWeight: "600",
  },
});
