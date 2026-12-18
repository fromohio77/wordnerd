import Constants from "expo-constants";
import { useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { Highlight } from "@/components/Highlight";
import { Icon } from "@/components/Icon";
import { Box, Button, H2, Input, T } from "@/components/ui";
import { useStore } from "@/lib/store";
import { ACCENTS, HIGHLIGHTS, useColors } from "@/lib/theme";

export default function Settings() {
  const c = useColors();
  const { session, goal, setGoal, prefs, setPrefs, setName, signOut, deleteAccount } = useStore();
  const [name, setNameInput] = useState((session?.user.user_metadata?.name as string | undefined) ?? "");
  const [saved, setSaved] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [delMsg, setDelMsg] = useState("");

  const saveName = async () => {
    await setName(name);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };
  const del = async () => {
    setDeleting(true); setDelMsg("");
    const ok = await deleteAccount();
    setDeleting(false);
    if (!ok) setDelMsg("삭제하지 못했어요. 잠시 후 다시 해주세요.");
  };

  const row = (label: string, child: React.ReactNode, hint?: string) => (
    <View style={{ gap: 8, paddingVertical: 14, borderTopWidth: 1, borderColor: c.line }}>
      <T w="semibold" size={14}>{label}</T>
      {child}
      {!!hint && <T size={12} color={c.mute}>{hint}</T>}
    </View>
  );

  const swatch = (hex: string, label: string, on: boolean, onPress: () => void) => (
    <Pressable key={hex} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }}
      style={{ alignItems: "center", gap: 4 }}>
      <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: hex, borderWidth: on ? 3 : 1, borderColor: on ? c.ink : c.line,
        alignItems: "center", justifyContent: "center" }}>
        {on && <Icon name="check" size={14} color={hex === "#1e1b2e" ? "#fff" : c.ink} strokeWidth={2.6} />}
      </View>
      <T size={11} color={on ? c.ink : c.mute}>{label}</T>
    </Pressable>
  );

  return (
    <View style={{ maxWidth: 680, width: "100%", gap: 16 }}>
      <T w="bold" size={22} style={{ letterSpacing: -0.4 }}>설정</T>

      <Box>
        <H2>프로필</H2>
        {row("이름", (
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Input value={name} onChangeText={setNameInput} placeholder="Theo" style={{ flex: 1 }} onSubmitEditing={saveName} />
            <Button label={saved ? "저장됨" : "저장"} kind="primary" onPress={saveName} />
          </View>
        ), "홈 인사말에 쓰여요.")}
        {row("이메일", <T color={c.mute}>{session?.user.email}</T>, "로그인할 때 쓰는 주소예요.")}
      </Box>

      <Box>
        <H2>학습</H2>
        {row("하루 복습 목표", (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Button small label="−" onPress={() => setGoal(goal - (goal > 10 ? 5 : 1))} />
            <T w="bold" size={18} style={{ minWidth: 56, textAlign: "center" }}>{goal}개</T>
            <Button small label="+" onPress={() => setGoal(goal + (goal >= 10 ? 5 : 1))} />
          </View>
        ), "내 기록의 '오늘의 목표'와 '오늘 할 일'에 반영돼요.")}
      </Box>

      <Box>
        <H2>화면</H2>
        {row("포인트 컬러", (
          <View style={{ flexDirection: "row", gap: 14, flexWrap: "wrap" }}>
            {ACCENTS.map(([hex, label]) => swatch(hex, label, prefs.accent.toLowerCase() === hex, () => setPrefs({ accent: hex })))}
          </View>
        ))}
        {row("형광펜 색", (
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: "row", gap: 14, flexWrap: "wrap" }}>
              {HIGHLIGHTS.map(([hex, label]) => swatch(hex, label, prefs.highlight.toLowerCase() === hex, () => setPrefs({ highlight: hex })))}
            </View>
            <View style={{ backgroundColor: c.lav, borderRadius: 10, padding: 16 }}>
              <T size={11} color={c.mute} style={{ marginBottom: 6 }}>미리보기</T>
              <Highlight size={24}>I wouldn't count on it</Highlight>
            </View>
          </View>
        ), "복습 카드와 Word Card에서 표현에 그어지는 색이에요.")}
      </Box>

      <Box>
        <H2>계정</H2>
        {row("로그아웃", <View style={{ flexDirection: "row" }}><Button label="로그아웃" onPress={signOut} /></View>)}
        {row("계정 삭제", (
          <View style={{ gap: 8 }}>
            <T size={14} color={c.mute}>저장한 표현, 복습 기록, 예문 Library가 모두 지워지고 되돌릴 수 없어요. 계속하려면 아래에 <T w="semibold" size={14}>삭제</T>라고 입력하세요.</T>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Input value={confirm} onChangeText={setConfirm} placeholder="삭제" style={{ flex: 1 }} accessibilityLabel="삭제 확인 입력" />
              <Button label="계정 삭제" onPress={del} loading={deleting} disabled={confirm.trim() !== "삭제"}
                style={{ backgroundColor: c.pinkD, borderWidth: 0 }} />
            </View>
            {!!delMsg && <T size={13} color={c.pinkD}>{delMsg}</T>}
          </View>
        ))}
      </Box>

      <Box>
        <H2>앱 정보</H2>
        {row("버전", <T color={c.mute}>{Constants.expoConfig?.version ?? "1.0.0"}</T>)}
        {row("데이터 출처", (
          <View style={{ gap: 4 }}>
            <T size={14} color={c.mute}>
              표현 정의: <T size={14} color={c.violet} onPress={() => Linking.openURL("https://en.wiktionary.org")}>Wiktionary</T> (CC BY-SA)
            </T>
            <T size={14} color={c.mute}>
              예문: <T size={14} color={c.violet} onPress={() => Linking.openURL("https://tatoeba.org")}>Tatoeba</T> (CC BY 2.0 FR)
            </T>
            <T size={14} color={c.mute}>폰트: Pretendard (SIL OFL 1.1)</T>
          </View>
        ))}
      </Box>
    </View>
  );
}
