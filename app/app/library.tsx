import { useState } from "react";
import { Linking, useWindowDimensions, View } from "react-native";
import { Icon } from "@/components/Icon";
import { Button, IconButton, Input, T } from "@/components/ui";
import { useStore } from "@/lib/store";
import { shadow, useColors } from "@/lib/theme";

/** 예문 Library: real sentences the user saved from the corpus or typed in. */
export default function Library() {
  const c = useColors();
  const { width } = useWindowDimensions();
  const wide = width >= 760;
  const { sentences, addSentence, deleteSentence } = useStore();
  const [q, setQ] = useState("");
  const [sentence, setSentence] = useState("");
  const [phrase, setPhrase] = useState("");
  const [src, setSrc] = useState("");
  const [busy, setBusy] = useState(false);

  const k = q.trim().toLowerCase();
  const rows = sentences.filter((s) => !k || `${s.sentence} ${s.phrase}`.toLowerCase().includes(k));
  const add = async () => {
    if (!sentence.trim()) return;
    setBusy(true);
    const isUrl = /^https:\/\//.test(src.trim());
    if (await addSentence({ sentence, phrase, source: isUrl ? "" : src, url: isUrl ? src.trim() : null })) {
      setSentence(""); setPhrase(""); setSrc("");
    }
    setBusy(false);
  };
  const col = { s: 2.6, p: 1.2, src: 1, d: 0.5, a: 44 };

  return (
    <View style={{ gap: 14 }}>
      <View style={{ justifyContent: "center" }}>
        <View style={{ position: "absolute", left: 14, zIndex: 1 }}><Icon name="search" color={c.mute} size={18} /></View>
        <Input value={q} onChangeText={setQ} placeholder="문장이나 표현으로 검색" style={{ paddingLeft: 42, backgroundColor: c.shell }} accessibilityLabel="예문 검색" />
      </View>
      <View style={{ flexDirection: wide ? "row" : "column", gap: 10 }}>
        <Input value={sentence} onChangeText={setSentence} placeholder="예) He grew up on a farm, which explains a lot." style={{ flex: 2.2, backgroundColor: c.shell }} accessibilityLabel="문장" />
        <Input value={phrase} onChangeText={setPhrase} placeholder="예) That explains a lot" style={{ flex: 1, backgroundColor: c.shell }} accessibilityLabel="표현" />
        <Input value={src} onChangeText={setSrc} placeholder="예) https://… 또는 넷플 Suits" style={{ flex: 1.2, backgroundColor: c.shell }} accessibilityLabel="출처" autoCapitalize="none" />
        <Button label="추가" kind="primary" onPress={add} loading={busy} />
      </View>

      <View style={[{ borderRadius: 12, overflow: "hidden", backgroundColor: c.shell, borderWidth: 1, borderColor: c.line }, shadow]}>
        {wide && (
          <View style={{ flexDirection: "row", backgroundColor: c.soft, borderBottomWidth: 1, borderColor: c.line, paddingVertical: 10, paddingHorizontal: 8 }}>
            {(["문장", "표현", "출처", "저장일"] as const).map((h, i) => (
              <View key={h} style={{ flex: [col.s, col.p, col.src, col.d][i], paddingHorizontal: 8 }}><T w="semibold" size={12} color={c.mute}>{h}</T></View>
            ))}
            <View style={{ width: col.a }} />
          </View>
        )}
        {!rows.length && (
          <T color={c.mute} style={{ padding: 36, textAlign: "center" }}>
            {sentences.length ? "찾는 문장이 없어요." : "아직 저장한 예문이 없어요. 홈의 \"실제로 쓰인 문장\"에서 ＋를 누르거나 위에서 직접 추가해 보세요."}
          </T>
        )}
        {rows.map((s, i) => {
          const d = new Date(s.created_at);
          const source = s.url
            ? <T size={13} color={c.mute} onPress={() => Linking.openURL(s.url!)} style={{ textDecorationLine: "underline" }}>{s.source || hostname(s.url)} ↗</T>
            : <T size={13} color={c.mute}>{s.source}</T>;
          return wide ? (
            <View key={s.id} style={{ flexDirection: "row", alignItems: "flex-start", borderTopWidth: i ? 1 : 0, borderColor: c.line, paddingVertical: 12, paddingHorizontal: 8 }}>
              <View style={{ flex: col.s, paddingHorizontal: 8, paddingTop: 6 }}><T size={15}>{s.sentence}</T></View>
              <View style={{ flex: col.p, paddingHorizontal: 8, paddingTop: 6 }}><T w="semibold">{s.phrase}</T></View>
              <View style={{ flex: col.src, paddingHorizontal: 8, paddingTop: 7 }}>{source}</View>
              <View style={{ flex: col.d, paddingHorizontal: 8, paddingTop: 7 }}><T size={13} color={c.mute}>{d.getMonth() + 1}/{d.getDate()}</T></View>
              <View style={{ width: col.a }}><IconButton name="bin" label="삭제" onPress={() => deleteSentence(s.id)} /></View>
            </View>
          ) : (
            <View key={s.id} style={{ borderTopWidth: i ? 1 : 0, borderColor: c.line, padding: 14, gap: 4 }}>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <T size={15} style={{ flex: 1 }}>{s.sentence}</T>
                <IconButton name="bin" label="삭제" onPress={() => deleteSentence(s.id)} />
              </View>
              {!!s.phrase && <T w="semibold" size={14}>{s.phrase}</T>}
              <View style={{ flexDirection: "row", gap: 10 }}>{source}<T size={13} color={c.mute}>{d.getMonth() + 1}/{d.getDate()}</T></View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function hostname(u: string) {
  try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return "링크"; }
}
