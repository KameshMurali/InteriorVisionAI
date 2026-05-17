import type { PropsWithChildren, ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { theme } from "@/Core/Theme/theme";

interface AppScreenProps extends PropsWithChildren {
  header?: ReactNode;
  scrollable?: boolean;
  padded?: boolean;
}

export const AppScreen = ({
  children,
  header,
  scrollable = true,
  padded = true,
}: AppScreenProps) => {
  const content = (
    <View style={[styles.content, padded && styles.padded]}>
      {header}
      {children}
    </View>
  );

  return (
    <LinearGradient
      colors={["#FFFDF9", "#F5EFE7", "#EFE4D6"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={styles.topGlow} />
      <View style={styles.bottomGlow} />
      {scrollable ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="automatic"
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topGlow: {
    position: "absolute",
    top: -120,
    right: -40,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(169,119,69,0.10)",
  },
  bottomGlow: {
    position: "absolute",
    bottom: -120,
    left: -60,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: "rgba(215,190,153,0.16)",
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
  },
  padded: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.xxl,
    gap: theme.spacing.lg,
  },
});
