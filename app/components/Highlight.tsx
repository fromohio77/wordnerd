import { View } from "react-native";
import { useColors } from "@/lib/theme";
import { T } from "./ui";

/** Big phrase with a highlighter stroke across the lower part of the text. */
export function Highlight({ children, size = 26, color, center }: { children: string; size?: number; color?: string; center?: boolean }) {
  const c = useColors();
  return (
    <View style={{ alignSelf: center ? "center" : "flex-start", maxWidth: "100%" }}>
      <View style={{ position: "absolute", left: -3, right: -3, bottom: size * 0.08, height: size * 0.42, backgroundColor: color ?? c.highlight, borderRadius: 2 }} />
      <T w="bold" size={size} style={{ letterSpacing: -size * 0.03, lineHeight: Math.round(size * 1.22), textAlign: center ? "center" : "left" }}>{children}</T>
    </View>
  );
}
