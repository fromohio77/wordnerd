import { useState } from "react";
import { View } from "react-native";
import { parseLines } from "@/lib/parse";
import { useStore } from "@/lib/store";
import { useColors } from "@/lib/theme";
import { Button, Input, T } from "./ui";

/** Add one or many expressions. "phrase: meaning" lines and pasted notes both work. */
export function AddForm({ compact = false }: { compact?: boolean }) {
  const c = useColors();
  const { addWords } = useStore();
  const [text, setText] = useState("");
  const [memo, setMemo] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(compact ? "" : "뜻·예문은 자동으로 채워져요. 여러 줄도 한 번에 돼요.");
  const n = parseLines(text).length;

  const submit = async () => {
    if (!n) return setMsg("표현을 적어주세요.");
    setBusy(true);
    setMsg(`${n}개 저장 중…`);
    try {
      const r = await addWords(text, memo);
      setText(""); setMemo("");
      const parts = [`${r.added}개 추가했어요`];
      if (r.skipped) parts.push(`${r.skipped}개는 이미 있어요`);
      if (r.none) parts.push(`${r.none}개는 사전에 없어서 뜻을 직접 적어주세요`);
      setMsg(parts.join(" · "));
    } catch {
      setMsg("저장하지 못했어요. 잠시 후 다시 해주세요.");
    }
    setBusy(false);
  };

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: compact ? "row" : "column", gap: 10, flexWrap: compact ? "wrap" : "nowrap" }}>
        <Input value={text} onChangeText={setText} multiline placeholder={"예) Phone it in\n예) I wouldn't count on it: 너무 기대하진 마"}
          style={[{ minHeight: compact ? 48 : 90, textAlignVertical: "top" }, !compact && { backgroundColor: c.shell }, compact && { flex: 2, minWidth: 240 }]} accessibilityLabel="표현" />
        <Input value={memo} onChangeText={setMemo} placeholder="예) 넷플 Suits에서 들음" style={compact ? { flex: 1, minWidth: 160 } : { backgroundColor: c.shell }}
          accessibilityLabel="메모" />
        {compact && <Button label="추가" kind="primary" onPress={submit} loading={busy} />}
      </View>
      {!compact && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <Button label={n > 1 ? `${n}개 추가하기` : "추가하기"} kind="primary" onPress={submit} loading={busy} />
          <T size={13} color={c.mute} style={{ flex: 1 }}>{msg}</T>
        </View>
      )}
      {compact && !!msg && <T size={13} color={c.mute}>{msg}</T>}
    </View>
  );
}
