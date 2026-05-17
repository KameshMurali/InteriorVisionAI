import { useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";

import { AppCard } from "@/UI/components/AppCard";
import { AppScreen } from "@/UI/components/AppScreen";
import { InputField } from "@/UI/components/InputField";
import { PrimaryButton } from "@/UI/components/PrimaryButton";
import { SectionHeader } from "@/UI/components/SectionHeader";
import { useAuth } from "@/Core/Auth/AuthContext";
import { useIsMountedRef } from "@/Core/Hooks/useIsMountedRef";

export default function ProfileTab() {
  const { session, updateProfile, signOut } = useAuth();
  const isMountedRef = useIsMountedRef();
  const [name, setName] = useState(session?.user.name ?? "");
  const [saving, setSaving] = useState(false);
  const persistedName = session?.user.name ?? "";
  const trimmedName = useMemo(() => name.trim(), [name]);
  const hasChanges = trimmedName !== persistedName.trim();

  useEffect(() => {
    setName(session?.user.name ?? "");
  }, [session?.user.name]);

  return (
    <AppScreen>
      <SectionHeader
        eyebrow="Account"
        title="Profile & Session"
        subtitle="Manage the account attached to your interior rendering workspace."
      />

      <AppCard title="User Profile" subtitle="Keep your designer identity and sign-in details current.">
        <InputField label="Name" value={name} onChangeText={setName} />
        <InputField
          label="Email"
          value={session?.user.email ?? ""}
          onChangeText={() => undefined}
          editable={false}
          helperText="Email address is managed by your sign-in account."
        />
        <PrimaryButton
          label="Save Profile"
          loading={saving}
          disabled={!session || saving || !hasChanges}
          onPress={async () => {
            if (!session) {
              Alert.alert("Profile unavailable", "Sign in again to update your profile.");
              return;
            }

            if (!trimmedName) {
              Alert.alert("Name required", "Enter your name before saving the profile.");
              return;
            }

            try {
              setSaving(true);
              await updateProfile({ name: trimmedName });
              if (isMountedRef.current) {
                setName(trimmedName);
              }
              Alert.alert("Profile saved", "Your profile details were updated successfully.");
            } catch (error) {
              Alert.alert("Save failed", error instanceof Error ? error.message : "Please try again.");
            } finally {
              if (isMountedRef.current) {
                setSaving(false);
              }
            }
          }}
        />
      </AppCard>

      <AppCard title="Session" subtitle="Sign out from the current design workstation when you're done.">
        <PrimaryButton label="Logout" tone="danger" onPress={() => signOut()} />
      </AppCard>
    </AppScreen>
  );
}
