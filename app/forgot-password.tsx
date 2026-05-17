import { useState } from "react";
import { Alert } from "react-native";

import { AppCard } from "@/UI/components/AppCard";
import { AppScreen } from "@/UI/components/AppScreen";
import { InputField } from "@/UI/components/InputField";
import { PrimaryButton } from "@/UI/components/PrimaryButton";
import { SectionHeader } from "@/UI/components/SectionHeader";
import { useAuth } from "@/Core/Auth/AuthContext";
import { useIsMountedRef } from "@/Core/Hooks/useIsMountedRef";
import { validateEmail } from "@/Utilities/validation";

export default function ForgotPasswordScreen() {
  const { resetPassword } = useAuth();
  const isMountedRef = useIsMountedRef();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  return (
    <AppScreen>
      <SectionHeader
        eyebrow="Recovery"
        title="Reset Password"
        subtitle="In mock mode this validates the email. In Supabase mode it sends a reset email."
      />

      <AppCard title="Password Recovery" subtitle="We’ll route you back into the app once account access is restored.">
        <InputField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
        <PrimaryButton
          label="Send Reset Link"
          loading={loading}
          onPress={async () => {
            try {
              if (!validateEmail(email)) {
                throw new Error("Please enter a valid email address.");
              }
              setLoading(true);
              await resetPassword(email);
              Alert.alert("Check your inbox", "If the account exists, the reset flow is ready.");
            } catch (error) {
              Alert.alert("Reset failed", error instanceof Error ? error.message : "Please try again.");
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
