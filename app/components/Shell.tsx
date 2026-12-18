import { router, usePathname } from "expo-router";
import React, { useState } from "react";
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useStore } from "@/lib/store";
import { counts, streak } from "@/lib/stats";
import { useColors } from "@/lib/theme";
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

  const nav = NAV.map((n) => {
    const on = n.href === "/" ? path === "/" : path.startsWith(n.href);
    return (
      <Pressable key={n.href} onPress={() => router.navigate(n.href)} accessibilityRole="link" accessibilityLabel={n.label}
        accessibilityState={{ selected: on }}
        style={{ width: wide ? 56 : 60, height: wide ? 56 : 48, borderRadius: 18, alignItems: "center", justifyContent: "center",
          backgroundColor: on ? c.lav : "transparent" }}>
        <Icon name={n.icon} color={on ? c.violet : c.mute} size={22} />
        {!wide && <T size={10} color={on ? c.violet : c.mute}>{n.label}</T>}
      </Pressable>
    );
  });

  const header = (
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 22 }}>
      <View style={{ flex: 1 }}>
        <T w="bold" size={wide ? 32 : 26} style={{ letterSpacing: -0.8, lineHeight: wide ? 38 : 32 }}>Hey {name},</T>
        <T color={c.mute} size={14}>{k.due ? `오늘 복습할 표현이 ${k.due}개 있어요` : "오늘 복습은 끝! 새 표현을 추가해 볼까요?"}</T>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: c.pink, borderRadius: 14, height: 44, paddingHorizontal: 12 }}>
        <Icon name="flame" color={c.pinkD} size={18} />
        <T w="bold" color={c.pinkD}>{streak(activity)}일</T>
      </View>
      <Pressable onPress={() => setPanel(true)} accessibilityRole="button" accessibilityLabel="내 기록 열기"
        style={{ flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: c.lav, borderRadius: 14, height: 44, paddingHorizontal: wide ? 14 : 12 }}>
        <Icon name="left" color={c.violet} size={18} />
        {wide && <T w="semibold" color={c.violet}>내 기록</T>}
      </Pressable>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: wide ? c.bg : c.shell }}>
      <SafeAreaView style={{ flex: 1 }} edges={["top", "left", "right"]}>
        <View style={{ flex: 1, flexDirection: "row", margin: wide ? 20 : 0, backgroundColor: c.shell, borderRadius: wide ? 32 : 0, overflow: "hidden" }}>
          {wide && (
            <View style={{ width: 88, alignItems: "center", paddingVertical: 26, gap: 10 }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.violet, alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
                <Icon name="book" color={c.onViolet} size={22} />
              </View>
              {nav}
              <View style={{ flex: 1 }} />
              <IconButton name="logout" label="로그아웃" onPress={signOut} />
            </View>
          )}
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: wide ? 32 : 18, paddingLeft: wide ? 16 : 18, paddingBottom: 40 }}
            keyboardShouldPersistTaps="handled">
            {/* content column: centered, capped width on large screens */}
            <View style={{ width: "100%", maxWidth: 1280, alignSelf: "center" }}>
              {header}
              {children}
            </View>
          </ScrollView>
        </View>
        {!wide && (
          <View style={{ flexDirection: "row", justifyContent: "space-around", paddingTop: 6, paddingBottom: 10, borderTopWidth: 1.5, borderColor: c.line, backgroundColor: c.shell }}>
            {nav}
          </View>
        )}
      </SafeAreaView>

      <Modal visible={panel} transparent animationType="fade" onRequestClose={() => setPanel(false)}>
        <View style={{ flex: 1, flexDirection: "row" }}>
          <Pressable style={{ flex: 1, backgroundColor: "rgba(30,27,46,0.25)" }} onPress={() => setPanel(false)} accessibilityLabel="닫기" />
          <View style={{ width: Math.min(400, width * 0.92), backgroundColor: c.shell }}>
            <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom", "right"]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 18, paddingBottom: 6 }}>
                <IconButton name="right" label="닫기" onPress={() => setPanel(false)} />
                <T w="bold" size={20} style={{ flex: 1 }}>내 기록</T>
                {!wide && <IconButton name="logout" label="로그아웃" onPress={() => { setPanel(false); signOut(); }} />}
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
