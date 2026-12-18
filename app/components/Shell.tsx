import { router, usePathname } from "expo-router";
import React, { useState } from "react";
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useStore } from "@/lib/store";
import { counts, streak } from "@/lib/stats";
import { radius, shadow, useColors } from "@/lib/theme";
import { Icon, IconName } from "./Icon";
import { RecordPanel } from "./RecordPanel";
import { IconButton, T } from "./ui";

const NAV: { href: "/" | "/list" | "/cards" | "/library" | "/timer"; icon: IconName; label: string }[] = [
  { href: "/", icon: "home", label: "홈" },
  { href: "/list", icon: "book", label: "단어장" },
  { href: "/cards", icon: "cards", label: "Word Card" },
  { href: "/library", icon: "quote", label: "예문" },
  { href: "/timer", icon: "timer", label: "Timer" },
];

/** App frame: sidebar on wide screens, bottom tab bar on phones, greeting header, "내 기록" side panel. */
export function Shell({ children }: { children: React.ReactNode }) {
  const c = useColors();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const path = usePathname();
  const { words, activity, signOut, session } = useStore();
  const [panel, setPanel] = useState(false);
  const k = counts(words);
  const name = (session?.user.user_metadata?.name as string | undefined) ?? session?.user.email?.split("@")[0] ?? "";

  const avatar = (size: number) => (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.violet, alignItems: "center", justifyContent: "center" }}>
      <T w="bold" size={size * 0.42} color={c.onViolet}>{(name || "?").trim().charAt(0).toUpperCase()}</T>
    </View>
  );

  const nav = NAV.map((n) => {
    const on = n.href === "/" ? path === "/" : path.startsWith(n.href);
    return (
      <Pressable key={n.href} onPress={() => router.navigate(n.href)} accessibilityRole="link" accessibilityLabel={n.label}
        accessibilityState={{ selected: on }}
        style={wide
          ? { height: 40, borderRadius: radius.control, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12,
              backgroundColor: on ? c.lav : "transparent" }
          : { width: 60, height: 48, borderRadius: radius.control, alignItems: "center", justifyContent: "center" }}>
        <Icon name={n.icon} color={on ? c.violet : c.mute} size={wide ? 18 : 22} strokeWidth={on ? 2.2 : 1.8} />
        <T size={wide ? 14 : 10} w={on ? "semibold" : "medium"} color={on ? (wide ? c.ink : c.violet) : c.mute}>{n.label}</T>
      </Pressable>
    );
  });

  const header = (
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 22 }}>
      <View style={{ flex: 1 }}>
        <T w="bold" size={wide ? 28 : 24} style={{ letterSpacing: -0.8, lineHeight: wide ? 34 : 30 }}>Hey, {name}</T>
        <T color={c.mute} size={14}>{k.due ? `오늘 복습할 표현이 ${k.due}개 있어요` : "오늘 복습은 끝! 새 표현을 추가해 볼까요?"}</T>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: c.pink, borderRadius: radius.control, height: 38, paddingHorizontal: 10 }}>
        <Icon name="flame" color={c.pinkD} size={16} />
        <T w="bold" size={14} color={c.pinkD}>{streak(activity)}일</T>
      </View>
      <Pressable onPress={() => setPanel(true)} accessibilityRole="button" accessibilityLabel="내 기록 열기"
        style={[{ flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: c.shell, borderRadius: radius.control, height: 38, paddingHorizontal: wide ? 12 : 10, borderWidth: 1, borderColor: c.line }]}>
        <Icon name="left" color={c.ink} size={16} />
        {wide && <T w="semibold" size={14}>내 기록</T>}
      </Pressable>
      {!wide && (
        <Pressable onPress={() => router.navigate("/settings")} accessibilityRole="link" accessibilityLabel="설정">{avatar(38)}</Pressable>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeAreaView style={{ flex: 1 }} edges={["top", "left", "right"]}>
        <View style={{ flex: 1, flexDirection: "row" }}>
          {wide && (
            <View style={{ width: 200, backgroundColor: c.shell, borderRightWidth: 1, borderColor: c.line, paddingVertical: 24, paddingHorizontal: 12, gap: 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, marginBottom: 24 }}>
                <View style={{ width: 26, height: 26, borderRadius: 7, backgroundColor: c.violet, alignItems: "center", justifyContent: "center" }}>
                  <T w="bold" color="#fff" size={14}>w</T>
                </View>
                <T w="bold" size={17} style={{ letterSpacing: -0.3 }}>wordnerd</T>
              </View>
              {nav}
              <View style={{ flex: 1 }} />
              <Pressable onPress={() => router.navigate("/settings")} accessibilityRole="link" accessibilityLabel="설정"
                style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 8, borderRadius: radius.control,
                  backgroundColor: path.startsWith("/settings") ? c.lav : "transparent" }}>
                {avatar(32)}
                <View style={{ flex: 1 }}>
                  <T w="semibold" size={14} numberOfLines={1}>{name}</T>
                  <T size={11} color={c.mute} numberOfLines={1}>설정</T>
                </View>
                <Icon name="gear" size={16} color={c.mute} />
              </Pressable>
            </View>
          )}
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: wide ? 32 : 18, paddingLeft: wide ? 36 : 18, paddingBottom: 40 }}
            keyboardShouldPersistTaps="handled">
            {/* content column: centered, capped width on large screens */}
            <View style={{ width: "100%", maxWidth: 1280, alignSelf: "center" }}>
              {header}
              {children}
            </View>
          </ScrollView>
        </View>
        {!wide && (
          <View style={{ flexDirection: "row", justifyContent: "space-around", paddingTop: 6, paddingBottom: 10, borderTopWidth: 1, borderColor: c.line, backgroundColor: c.shell }}>
            {nav}
          </View>
        )}
      </SafeAreaView>

      <Modal visible={panel} transparent animationType="fade" onRequestClose={() => setPanel(false)}>
        <View style={{ flex: 1, flexDirection: "row" }}>
          <Pressable style={{ flex: 1, backgroundColor: "rgba(30,27,46,0.3)" }} onPress={() => setPanel(false)} accessibilityLabel="닫기" />
          <View style={{ width: Math.min(400, width * 0.92), backgroundColor: c.bg }}>
            <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom", "right"]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 18, paddingBottom: 6 }}>
                <IconButton name="right" label="닫기" onPress={() => setPanel(false)} />
                <T w="bold" size={20} style={{ flex: 1 }}>내 기록</T>
              </View>
              <ScrollView contentContainerStyle={{ padding: 18, paddingTop: 8 }}>
                <RecordPanel onNavigate={() => setPanel(false)} />
              </ScrollView>
            </SafeAreaView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
