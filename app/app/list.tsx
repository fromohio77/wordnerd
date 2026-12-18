import { useMemo, useState } from "react";
import { Linking, useWindowDimensions, View } from "react-native";
import { AddForm } from "@/components/AddForm";
import { Icon } from "@/components/Icon";
import { Dropdown } from "@/components/Dropdown";
import { Button, IconButton, Input, T } from "@/components/ui";
import { meaningOf, useStore, Word } from "@/lib/store";
import { shadow, useColors } from "@/lib/theme";

const SORTS = [["new", "추가순"], ["starred", "헷갈림"]] as const;
type Sort = (typeof SORTS)[number][0];

export default function List() {
  const c = useColors();
  const { width } = useWindowDimensions();
  const wide = width >= 760;
  const { words, loading, updateWord, deleteWord, restoreWord, refillWord } = useStore();
  const [filling, setFilling] = useState<string | null>(null);
  const [fillMsg, setFillMsg] = useState<Record<string, string>>({});
  const refill = async (id: string) => {
    setFilling(id);
    const r = await refillWord(id);
    setFilling(null);
    setFillMsg((m) => ({ ...m, [id]: r === "none" ? "사전에 없고 자동 채우기(LLM 키)가 아직 꺼져 있어요. 연필을 눌러 뜻을 직접 적을 수 있어요." : r === "error" ? "채우지 못했어요. 잠시 후 다시 해주세요." : "" }));
  };
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("new");
  const [editing, setEditing] = useState<string | null>(null);
  const [undo, setUndo] = useState<Word | null>(null);

  const rows = useMemo(() => {
    const k = q.trim().toLowerCase();
    return words
      .filter((w) => !k || `${w.phrase} ${meaningOf(w)} ${w.memo}`.toLowerCase().includes(k))
      .sort((a, b) => (sort === "starred" ? Number(b.starred) - Number(a.starred) : 0) || b.created_at.localeCompare(a.created_at));
  }, [words, q, sort]);

  const del = async (id: string) => {
    const w = await deleteWord(id);
    if (w) { setUndo(w); setTimeout(() => setUndo((u) => (u?.id === w.id ? null : u)), 6000); }
  };

  const cols = { star: 44, phrase: 1.1, meaning: 1.1, ex: 2, memo: 0.8, act: 84 };

  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap", alignItems: "center", zIndex: 10 }}>
        <View style={{ flex: 1, minWidth: 240, justifyContent: "center" }}>
          <View style={{ position: "absolute", left: 14, zIndex: 1 }}><Icon name="search" color={c.mute} size={18} /></View>
          <Input value={q} onChangeText={setQ} placeholder="표현이나 뜻으로 검색" style={{ paddingLeft: 42, backgroundColor: c.shell }} accessibilityLabel="검색" />
        </View>
        <Dropdown label="정렬" value={sort} options={SORTS} onChange={setSort} />
      </View>

      <AddForm compact />

      <View style={[{ borderRadius: 12, overflow: "hidden", backgroundColor: c.shell, borderWidth: 1, borderColor: c.line }, shadow]}>
        {wide && (
          <View style={{ flexDirection: "row", backgroundColor: c.soft, borderBottomWidth: 1, borderColor: c.line, paddingVertical: 10, paddingHorizontal: 8 }}>
            <View style={{ flexDirection: "row", flex: cols.phrase }}>
              <View style={{ width: cols.star }} />
              <View style={{ flex: 1, paddingHorizontal: 8 }}><T w="semibold" size={12} color={c.mute}>표현</T></View>
            </View>
            {(["뜻", "예문", "메모"] as const).map((h, i) => (
              <View key={h} style={{ flex: [cols.meaning, cols.ex, cols.memo][i], paddingHorizontal: 8 }}>
                <T w="semibold" size={12} color={c.mute}>{h}</T>
              </View>
            ))}
            <View style={{ width: cols.act }} />
          </View>
        )}
        {!rows.length && (
          <T color={c.mute} style={{ padding: 36, textAlign: "center" }}>
            {loading ? "불러오는 중…" : words.length ? "찾는 표현이 없어요." : "아직 저장한 표현이 없어요. 위에서 추가해 보세요."}
          </T>
        )}
        {rows.map((w, i) => editing === w.id ? (
          <EditRow key={w.id} w={w} onDone={() => setEditing(null)} save={(patch) => updateWord(w.id, patch)} />
        ) : (
          <View key={w.id} style={{ flexDirection: wide ? "row" : "column", borderTopWidth: i ? 1 : 0, borderColor: c.line, paddingVertical: 12, paddingHorizontal: 8, gap: wide ? 0 : 6 }}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", width: wide ? undefined : "100%", flex: wide ? cols.phrase : undefined }}>
              <View style={{ width: cols.star, alignItems: "center" }}>
                <IconButton name="star" label={w.starred ? "헷갈림 표시 해제" : "헷갈림 표시"} active={w.starred} fill={w.starred}
                  onPress={() => updateWord(w.id, { starred: !w.starred })} />
              </View>
              <View style={{ flex: 1, paddingHorizontal: 8, paddingTop: 6 }}>
                <T w="semibold" size={16}>{w.phrase}</T>
              </View>
              {!wide && <Actions onEdit={() => setEditing(w.id)} onDelete={() => del(w.id)} />}
            </View>
            <View style={{ flex: wide ? cols.meaning : undefined, paddingHorizontal: 8, paddingLeft: wide ? 8 : cols.star + 8, paddingTop: wide ? 6 : 0 }}>
              <T size={14}>{meaningOf(w) || "—"}</T>
              {!w.expression_id && (
                <T size={12} w="semibold" color={c.violet} onPress={filling ? undefined : () => refill(w.id)} style={{ marginTop: 4 }}>
                  {filling === w.id ? "채우는 중…" : "↻ 뜻·예문 채우기"}
                </T>
              )}
              {!!fillMsg[w.id] && <T size={12} color={c.mute} style={{ marginTop: 2 }}>{fillMsg[w.id]}</T>}
              {!!w.expressions?.nuance_ko && <T size={12} color={c.mute}>{w.expressions.nuance_ko}</T>}
            </View>
            <View style={{ flex: wide ? cols.ex : undefined, paddingHorizontal: 8, paddingLeft: wide ? 8 : cols.star + 8, paddingTop: wide ? 6 : 0, gap: 8 }}>
              {(w.expressions?.examples ?? []).slice(0, 2).map((e) => (
                <View key={e.en}>
                  <T size={14}>{e.en}</T>
                  {!!e.ko && <T size={12} color={c.mute}>{e.ko}</T>}
                  {e.source === "tatoeba" && !!e.source_ref && (
                    <T size={11} color={c.mute} onPress={() => Linking.openURL(e.source_ref!)}>Tatoeba · {e.license} ↗</T>
                  )}
                </View>
              ))}
            </View>
            <View style={{ flex: wide ? cols.memo : undefined, paddingHorizontal: 8, paddingLeft: wide ? 8 : cols.star + 8, paddingTop: wide ? 6 : 0 }}>
              {!!w.memo && <T size={13} color={c.mute}>{wide ? "" : "메모 · "}{w.memo}</T>}
            </View>
            {wide && <View style={{ width: cols.act }}><Actions onEdit={() => setEditing(w.id)} onDelete={() => del(w.id)} /></View>}
          </View>
        ))}
      </View>

      {!!undo && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, alignSelf: "center", backgroundColor: c.ink, borderRadius: 12, paddingLeft: 16, padding: 6 }}>
          <T color={c.shell} size={14}>"{undo.phrase}" 삭제했어요</T>
          <Button label="되돌리기" small kind="primary" onPress={() => { restoreWord(undo); setUndo(null); }} />
        </View>
      )}
    </View>
  );
}

function Actions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <View style={{ flexDirection: "row" }}>
      <IconButton name="pen" label="수정" onPress={onEdit} />
      <IconButton name="bin" label="삭제" onPress={onDelete} />
    </View>
  );
}

function EditRow({ w, onDone, save }: { w: Word; onDone: () => void; save: (p: { phrase: string; meaning: string; memo: string }) => Promise<void> }) {
  const c = useColors();
  const [phrase, setPhrase] = useState(w.phrase);
  const [meaning, setMeaning] = useState(meaningOf(w));
  const [memo, setMemo] = useState(w.memo);
  return (
    <View style={{ padding: 12, gap: 8, borderTopWidth: 1, borderColor: c.line, backgroundColor: c.soft }}>
      <Input value={phrase} onChangeText={setPhrase} placeholder="표현" style={{ backgroundColor: c.shell }} />
      <Input value={meaning} onChangeText={setMeaning} placeholder="뜻" style={{ backgroundColor: c.shell }} />
      <Input value={memo} onChangeText={setMemo} placeholder="메모" style={{ backgroundColor: c.shell }} />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button label="저장" kind="primary" small onPress={async () => { await save({ phrase: phrase.trim(), meaning: meaning.trim(), memo: memo.trim() }); onDone(); }} />
        <Button label="취소" kind="ghost" small onPress={onDone} />
      </View>
    </View>
  );
}
