import { useState } from "react";
import { Alert } from "react-native";

import { AppCard } from "@/UI/components/AppCard";
import { AppScreen } from "@/UI/components/AppScreen";
import { InputField } from "@/UI/components/InputField";
import { PrimaryButton } from "@/UI/components/PrimaryButton";
import { SectionHeader } from "@/UI/components/SectionHeader";
import { useAuth } from "@/Core/Auth/AuthContext";
import { useIsMountedRef } from "@/Core/Hooks/useIsMountedRef";
import { validateDisplayName, validateEmail, validatePassword } from "@/Utilities/validation";

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const isMountedRef = useIsMountedRef();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  return (
    <AppScreen>
      <SectionHeader
        eyebrow="New Account"
        title="Create Your Account"
        subtitle="Set up a private design workspace where each project, room, and finish stays saved to your account."
      />

      <AppCard title="Registration" subtitle="Your projects are stored under your authenticated profile." tone="hero">
        <InputField label="Full Name" value={name} onChangeText={setName} />
        <InputField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
        <InputField
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          helperText="Use at least 6 characters for the MVP."
        />
        <PrimaryButton
          label="Create Account"
          loading={loading}
          onPress={async () => {
            try {
              if (!validateDisplayName(name)) {
                throw new Error("Please enter your full name.");
              }
              if (!validateEmail(email)) {
                throw new Error("Please enter a valid email address.");
              }
              if (!validatePassword(password)) {
                throw new Error("Password must be at least 6 characters.");
              }
              setLoading(true);
              await signUp({ name, email, password });
            } catch (error) {
              Alert.alert("Registration failed", error instanceof Error ? error.message : "Please try again.");
            } finally {
              if (isMountedRef.current) {
                setLoading(false);
              }
            }
          }}
        />
      </AppCard>
    </AppScreen>
  );
}
