import { useColorScheme } from "react-native";

const light = {
  bg: "#efedf8",
  shell: "#ffffff",
  soft: "#f6f5fb",
  ink: "#1e1b2e",
  mute: "#8e8aa3",
  line: "#d9d3ea",
  violet: "#7b6cf0",
  lav: "#eeeafc",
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
  line: "#3f3853",
  violet: "#a89cff",
  lav: "#2c2742",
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
