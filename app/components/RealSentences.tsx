import { useMemo, useState } from "react";
import { Linking, View } from "react-native";
import { useStore } from "@/lib/store";
import { useColors } from "@/lib/theme";
import { Box, H2, IconButton, T } from "./ui";

/**
 * 실제로 쓰인 문장: real sentences from the corpus (Tatoeba, CC BY 2.0 FR) that contain the
 * user's expressions. They come from the catalog's examples table, so no web search and no LLM.
 */
export function RealSentences() {
  const c = useColors();
  const { words, sentences, addSentence } = useStore();
  const [seed, setSeed] = useState(0);

  const pool = useMemo(() => words.flatMap((w) =>
    (w.expressions?.examples ?? []).filter((e) => e.source === "tatoeba").map((e) => ({ ...e, phrase: w.phrase }))), [words]);
  const picks = useMemo(() => {
    const xs = [...pool];
    for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(((Math.sin(seed * 9301 + i) + 1) / 2) * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; }
    return xs.slice(0, 3);
  }, [pool, seed]);
  const saved = new Set(sentences.map((s) => s.sentence.trim().toLowerCase()));

  return (
    <Box style={{ backgroundColor: c.shell, borderWidth: 1.5, borderColor: c.line }}>
      <H2 right={<View style={{ borderWidth: 1.5, borderColor: c.line, borderRadius: 18 }}><IconButton name="refresh" label="다시 찾기" onPress={() => setSeed((s) => s + 1)} /></View>}>실제로 쓰인 문장</H2>
      {!picks.length && <T size={13} color={c.mute}>저장한 표현이 들어간 실제 문장이 코퍼스에 아직 없어요.</T>}
      {picks.map((e, k) => {
        const on = saved.has(e.en.trim().toLowerCase());
        return (
          <View key={e.en} style={{ flexDirection: "row", gap: 12, paddingVertical: 12, borderTopWidth: k ? 1.5 : 0, borderColor: c.line }}>
            <View style={{ flex: 1, gap: 2 }}>
              <T w="semibold" size={13} color={c.violet}>{e.phrase}</T>
              <T size={15}>{e.en}</T>
              {!!e.ko && <T size={13} color={c.mute}>{e.ko}</T>}
              {!!e.source_ref && <T size={12} color={c.mute} onPress={() => Linking.openURL(e.source_ref!)}>Tatoeba · {e.license} ↗</T>}
            </View>
            <View style={{ borderWidth: 1.5, borderColor: c.line, borderRadius: 20, alignSelf: "flex-start", backgroundColor: on ? c.lav : c.shell }}>
              <IconButton name={on ? "check" : "plus"} label={on ? "저장됨" : "예문 Library에 저장"} size={38} color={c.violet}
                onPress={on ? undefined : () => addSentence({ sentence: e.en, phrase: e.phrase, source: "Tatoeba", url: e.source_ref, license: e.license })} />
            </View>
          </View>
        );
      })}
    </Box>
  );
}
