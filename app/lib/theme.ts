import { createContext, useContext } from "react";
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

/** User display preferences (settings screen). */
export type Prefs = { accent: string; highlight: string };
export const DEFAULT_PREFS: Prefs = { accent: "#7b6cf0", highlight: "#e4ff6e" };
export const PrefsContext = createContext<Prefs>(DEFAULT_PREFS);

export const ACCENTS = [
  ["#7b6cf0", "라벤더"], ["#4f7cff", "블루"], ["#17a27a", "그린"], ["#e0569b", "핑크"], ["#f08a24", "오렌지"], ["#1e1b2e", "잉크"],
] as const;
export const HIGHLIGHTS = [
  ["#e4ff6e", "라임"], ["#ffe066", "옐로"], ["#ffc2dd", "핑크"], ["#c8bfff", "라벤더"], ["#b5f0d6", "민트"],
] as const;

/** Mix a hex color with white (light theme) or the dark surface (dark theme). */
function tint(hex: string, amount: number, base: string): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [a, b] = [p(hex), p(base)];
  return "#" + a.map((v, i) => Math.round(v * amount + b[i] * (1 - amount)).toString(16).padStart(2, "0")).join("");
}

export function useColors(): Colors & { highlight: string } {
  const scheme = useColorScheme() === "dark" ? dark : light;
  const { accent, highlight } = useContext(PrefsContext);
  if (accent === DEFAULT_PREFS.accent) return { ...scheme, highlight };
  return { ...scheme, violet: accent, lav: tint(accent, 0.13, scheme === dark ? "#1d1a27" : "#ffffff"), highlight };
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
