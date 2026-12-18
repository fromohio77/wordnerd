import { Platform, useColorScheme, ViewStyle } from "react-native";

// wordnerd palette: lavender primary, deep plum ink, pink accent. Small radii, typographic hierarchy.
// (Key names are kept from the first version so screens don't need renaming: `violet` = primary.)
const light = {
  bg: "#f6f5fb",
  shell: "#ffffff",
  soft: "#f3f2f8",
  ink: "#1e1b2e",
  mute: "#8a86a0",
  line: "#e8e5f2",
  violet: "#7b6cf0",   // primary (lavender)
  lav: "#eeeafc",      // primary tint
  navy: "#1e1b2e",
  navySoft: "#2c2742",
  mintD: "#4ea688",
  pink: "#fbe8f6",
  pinkD: "#cf6db7",
  creamD: "#c9a24f",
  onViolet: "#ffffff",
};
const dark: typeof light = {
  bg: "#15131d",
  shell: "#1d1a27",
  soft: "#24202f",
  ink: "#efecf7",
  mute: "#9a95ad",
  line: "#332d42",
  violet: "#a89cff",
  lav: "#2c2742",
  navy: "#0f0d16",
  navySoft: "#24202f",
  mintD: "#7fd3b6",
  pink: "#3a2437",
  pinkD: "#ef9edb",
  creamD: "#e7c886",
  onViolet: "#15131d",
};
export type Colors = typeof light;

export function useColors(): Colors {
  return useColorScheme() === "dark" ? dark : light;
}

export const radius = { card: 12, control: 10, chip: 6 };

/** Soft card shadow (iOS/web) with an Android elevation fallback. */
export const shadow = (Platform.OS === "web"
  ? { boxShadow: "0 1px 2px rgba(30,27,46,0.04), 0 4px 16px rgba(30,27,46,0.05)" }
  : { shadowColor: "#1e1b2e", shadowOpacity: 0.05, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 2 }) as ViewStyle;

export const font = {
  regular: "Pretendard-Regular",
  medium: "Pretendard-Medium",
  semibold: "Pretendard-SemiBold",
  bold: "Pretendard-Bold",
};

export const fontFiles = {
  [font.regular]: require("../assets/fonts/Pretendard-Regular.otf"),
  [font.medium]: require("../assets/fonts/Pretendard-Medium.otf"),
  [font.semibold]: require("../assets/fonts/Pretendard-SemiBold.otf"),
  [font.bold]: require("../assets/fonts/Pretendard-Bold.otf"),
};
