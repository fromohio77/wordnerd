import { Platform, useColorScheme, ViewStyle } from "react-native";

// wordnerd palette: vivid blue as the main color, navy for weight, coral/peach as the warm accent.
// (Key names are kept from the first version so screens don't need renaming: `violet` = primary.)
const light = {
  bg: "#f4f6fb",
  shell: "#ffffff",
  soft: "#f1f3f8",
  ink: "#1b2340",
  mute: "#7a8199",
  line: "#e3e7f0",
  violet: "#2f6bff",   // primary
  lav: "#e8efff",      // primary tint
  navy: "#1b2340",
  navySoft: "#2a3457",
  mintD: "#17a27a",
  pink: "#ffebe3",     // peach
  pinkD: "#ff6b4a",    // coral
  creamD: "#f5a524",
  onViolet: "#ffffff",
};
const dark: typeof light = {
  bg: "#0f1424",
  shell: "#171d31",
  soft: "#1f2640",
  ink: "#eef1fa",
  mute: "#9aa2bd",
  line: "#2a3352",
  violet: "#5b8cff",
  lav: "#1f2b4f",
  navy: "#0b1020",
  navySoft: "#1a2240",
  mintD: "#4fd1a5",
  pink: "#3a2420",
  pinkD: "#ff8a6e",
  creamD: "#f7bd4f",
  onViolet: "#ffffff",
};
export type Colors = typeof light;

export function useColors(): Colors {
  return useColorScheme() === "dark" ? dark : light;
}

export const radius = { card: 16, control: 12, chip: 10 };

/** Soft card shadow (iOS/web) with an Android elevation fallback. */
export const shadow = (Platform.OS === "web"
  ? { boxShadow: "0 6px 24px rgba(27,35,64,0.07)" }
  : { shadowColor: "#1b2340", shadowOpacity: 0.07, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 2 }) as ViewStyle;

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
