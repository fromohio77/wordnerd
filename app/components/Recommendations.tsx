import { useEffect, useState } from "react";
import { ActivityIndicator, Linking, View } from "react-native";
import { normalizePhrase } from "@/lib/parse";
import { Rec, useStore } from "@/lib/store";
import { useColors } from "@/lib/theme";
import { Box, H2, IconButton, T } from "./ui";

/** Content-based recommendations from the `recommend` edge function (embeddings + MMR, no LLM). */
export function Recommendations() {
  const c = useColors();
  const { recs, recsLoading, loadRecs, saveRec, words } = useStore();
  const [saving, setSaving] = useState<number | null>(null);
  useEffect(() => { if (recs === null) loadRecs(); }, [recs, loadRecs]);
  const have = new Set(words.map((w) => normalizePhrase(w.phrase)));

  const save = async (r: Rec) => {
    setSaving(r.expression_id);
    try { await saveRec(r); } finally { setSaving(null); }
  };

  return (
    <Box style={{ backgroundColor: c.shell, borderWidth: 1.5, borderColor: c.line }}>
      <H2 right={<View style={{ borderWidth: 1.5, borderColor: c.line, borderRadius: 18 }}><IconButton name="refresh" label="새로 추천" onPress={() => loadRecs(true)} /></View>}>이런 표현은 어때요?</H2>
      {recsLoading && <ActivityIndicator color={c.violet} style={{ marginVertical: 24 }} />}
      {!recsLoading && recs?.length === 0 && <T size={13} color={c.mute}>아직 추천할 표현이 없어요. 표현을 몇 개 더 저장해 보세요.</T>}
      {!recsLoading && recs?.map((r, k) => {
        const done = have.has(normalizePhrase(r.phrase));
        return (
          <View key={r.expression_id} style={{ flexDirection: "row", gap: 12, paddingVertical: 14, borderTopWidth: k ? 1.5 : 0, borderColor: c.line }}>
            <View style={{ flex: 1, gap: 2 }}>
              <T w="semibold" size={18} style={{ letterSpacing: -0.2 }}>{r.phrase}</T>
              <T size={14}>{r.meaning_ko}</T>
              {!!r.example && (
                <T size={13} color={c.mute}>
                  {r.example.en}{r.example.ko ? `\n${r.example.ko}` : ""}
                  {r.example.source === "tatoeba" && r.example.source_ref ? (
                    <T size={11} color={c.mute} onPress={() => Linking.openURL(r.example!.source_ref!)}>{"  "}Tatoeba ↗</T>
                  ) : null}
                </T>
              )}
              {!!r.because && (
                <View style={{ alignSelf: "flex-start", backgroundColor: c.soft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, marginTop: 6 }}>
                  <T size={12} color={c.mute}>'{r.because}'와 비슷해요</T>
                </View>
              )}
            </View>
            <View style={{ backgroundColor: done ? c.lav : c.shell, borderWidth: 1.5, borderColor: c.line, borderRadius: 20, alignSelf: "flex-start" }}>
              {saving === r.expression_id ? <ActivityIndicator color={c.violet} style={{ width: 40, height: 40 }} /> :
                <IconButton name={done ? "check" : "plus"} label={done ? "저장됨" : "단어장에 저장"} size={40}
                  color={c.violet} onPress={done ? undefined : () => save(r)} />}
            </View>
          </View>
        );
      })}
    </Box>
  );
}
