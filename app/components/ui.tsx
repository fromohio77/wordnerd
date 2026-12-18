import React from "react";
import {
  ActivityIndicator, Pressable, StyleProp, StyleSheet, Text as RNText, TextInput, TextInputProps,
  TextProps, TextStyle, View, ViewProps, ViewStyle,
} from "react-native";
import { font, radius, shadow, useColors } from "@/lib/theme";
import { Icon, IconName } from "./Icon";

type W = "regular" | "medium" | "semibold" | "bold";

export function T({ w = "regular", size = 15, color, style, ...rest }: TextProps & { w?: W; size?: number; color?: string }) {
  const c = useColors();
  return <RNText {...rest} style={[{ fontFamily: font[w], fontSize: size, color: color ?? c.ink, lineHeight: Math.round(size * 1.5) }, style]} />;
}

export function H2({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={s.h2}>
      <T w="bold" size={17} style={{ letterSpacing: -0.3, flex: 1 }}>{children}</T>
      {right}
    </View>
  );
}

export function Box({ style, ...rest }: ViewProps) {
  const c = useColors();
  return <View {...rest} style={[{ backgroundColor: c.shell, borderRadius: radius.card, padding: 18, borderWidth: 1, borderColor: c.line }, shadow, style]} />;
}

type BtnProps = {
  label: string; onPress?: () => void; kind?: "primary" | "soft" | "ghost"; disabled?: boolean;
  loading?: boolean; style?: StyleProp<ViewStyle>; small?: boolean;
};
export function Button({ label, onPress, kind = "soft", disabled, loading, style, small }: BtnProps) {
  const c = useColors();
  const bg = kind === "primary" ? c.violet : kind === "soft" ? c.shell : "transparent";
  const fg = kind === "primary" ? c.onViolet : kind === "ghost" ? c.mute : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        { backgroundColor: bg, borderWidth: kind === "soft" ? 1 : 0, borderColor: c.line, minHeight: small ? 34 : 42, paddingHorizontal: small ? 10 : 16, borderRadius: radius.control,
          alignItems: "center", justifyContent: "center", flexDirection: "row", opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <T w="semibold" size={small ? 13 : 15} color={fg}>{label}</T>}
    </Pressable>
  );
}

export function IconButton({ name, onPress, color, active, label, size = 32, fill }: {
  name: IconName; onPress?: () => void; color?: string; active?: boolean; label: string; size?: number; fill?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        width: size, height: size, borderRadius: radius.chip, alignItems: "center", justifyContent: "center",
        backgroundColor: pressed || hovered ? c.soft : "transparent",
      })}
    >
      <Icon name={name} size={17} color={color ?? (active ? c.violet : c.mute)} fill={fill} />
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress?: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={{ backgroundColor: on ? c.violet : c.shell, borderWidth: 1, borderColor: on ? c.violet : c.line, borderRadius: radius.control, paddingHorizontal: 12, minHeight: 34, justifyContent: "center" }}
    >
      <T w={on ? "semibold" : "medium"} size={13} color={on ? c.onViolet : c.mute}>{label}</T>
    </Pressable>
  );
}

export function Input({ style, ...rest }: TextInputProps & { style?: StyleProp<TextStyle> }) {
  const c = useColors();
  return (
    <TextInput
      placeholderTextColor={c.mute}
      {...rest}
      style={[{ fontFamily: font.regular, fontSize: 16, color: c.ink, backgroundColor: c.soft, borderRadius: radius.control,
        paddingHorizontal: 12, paddingVertical: 10, minHeight: 42 }, style]}
    />
  );
}

const s = StyleSheet.create({
  h2: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
});
