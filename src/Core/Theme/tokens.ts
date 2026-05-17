import { Platform } from "react-native";

export const colors = {
  background: "#F4EFE7",
  backgroundElevated: "#FBF7F2",
  surface: "#FFFDF9",
  surfaceMuted: "#EFE6DA",
  surfaceSoft: "#F8F1E8",
  cardBorder: "#E5D6C3",
  cardBorderStrong: "#D5C0A5",
  text: "#1C1916",
  textMuted: "#6F675E",
  textSoft: "#9B9186",
  accent: "#A97745",
  accentDeep: "#7D5630",
  accentSoft: "#EBD7C0",
  accentSurface: "#FBF1E4",
  success: "#356B53",
  warning: "#A8682A",
  danger: "#AF4E46",
  white: "#FFFFFF",
  charcoal: "#26211D",
  black: "#141210",
};

export const spacing = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
};

export const radii = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 32,
  xxl: 40,
  pill: 999,
};

export const shadows = {
  card: {
    shadowColor: "#6D5641",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 14 },
    shadowRadius: 24,
    elevation: 8,
  },
  hero: {
    shadowColor: "#5A432B",
    shadowOpacity: 0.16,
    shadowOffset: { width: 0, height: 18 },
    shadowRadius: 30,
    elevation: 10,
  },
};

export const typography = {
  headingFamily: "Georgia",
  bodyFamily: Platform.select({
    ios: "Avenir Next",
    android: "sans-serif",
    default: "System",
  }),
};
