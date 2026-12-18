import { useEffect, useMemo, useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { Highlight } from "@/components/Highlight";
import { Button, Chip, T } from "@/components/ui";
import { isDue } from "@/lib/srs";
import { meaningOf, useStore, Word } from "@/lib/store";
import { useColors } from "@/lib/theme";

const DECKS = [["due", "오늘 복습"], ["starred", "헷갈림만"], ["all", "전체"]] as const;
type Deck = (typeof DECKS)[number][0];
const shuffle = <X,>(xs: X[]) => [...xs].sort(() => Math.random() - 0.5);

export default function Cards() {
  const c = useColors();
  const { words, review } = useStore();
  const [mode, setMode] = useState<"flip" | "quiz">("flip");
  const [deck, setDeck] = useState<Deck>("due");
  const [rev, setRev] = useState(false);
  const [ids, setIds] = useState<string[]>([]);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const [opts, setOpts] = useState<Word[]>([]);
  const [score, setScore] = useState(0);

  const build = () => {
    const pool = words.filter((w) => (deck === "all" ? true : deck === "starred" ? w.starred : isDue(w)));
    setIds(shuffle(pool).map((w) => w.id));
    setI(0); setFlipped(false); setPick(null); setScore(0);
  };
  // rebuild when the deck or mode changes, or once words have loaded
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(build, [deck, mode, words.length > 0]);

  const cur = useMemo(() => words.find((w) => w.id === ids[i]), [words, ids, i]);
  const withMeaning = words.filter((w) => meaningOf(w));

  useEffect(() => {
    if (mode !== "quiz" || !cur) return;
    setOpts(shuffle([cur, ...shuffle(withMeaning.filter((w) => w.id !== cur.id)).slice(0, 3)]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, cur?.id]);

  const next = () => { setI((n) => n + 1); setFlipped(false); setPick(null); };
  const grade = (g: 0 | 2) => { if (cur) { review(cur.id, g, "flip"); next(); } };
  const answer = (w: Word) => {
    if (!cur || pick) return;
    setPick(w.id);
    const ok = w.id === cur.id;
    if (ok) setScore((s) => s + 1);
    review(cur.id, ok ? 2 : 0, "quiz");
  };

  useEffect(() => {
    if (Platform.OS !== "web") return;
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (mode === "flip") {
        if (e.key === " ") { e.preventDefault(); setFlipped((f) => !f); }
        if (e.key === "ArrowLeft") grade(0);
        if (e.key === "ArrowRight") grade(2);
      } else {
        if (/^[1-4]$/.test(e.key) && !pick && opts[+e.key - 1]) answer(opts[+e.key - 1]);
        if ((e.key === "Enter" || e.key === "ArrowRight") && pick) next();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  const n = ids.length;
  const done = i >= n;
  const ex = cur?.expressions?.examples?.[0];
  const front = rev ? meaningOf(cur!) : cur?.phrase;
  const back = rev ? cur?.phrase : cur ? meaningOf(cur) : "";

  return (
    <View style={{ maxWidth: 660, width: "100%", alignSelf: "center", gap: 14 }}>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <View style={{ flexDirection: "row", backgroundColor: c.shell, borderRadius: 10, padding: 3, gap: 3, borderWidth: 1, borderColor: c.line }}>
          {(["flip", "quiz"] as const).map((m) => (
            <Pressable key={m} onPress={() => setMode(m)} accessibilityRole="button" accessibilityState={{ selected: mode === m }}
              style={{ paddingHorizontal: 14, minHeight: 32, justifyContent: "center", borderRadius: 8, backgroundColor: mode === m ? c.violet : "transparent" }}>
              <T w="semibold" size={14} color={mode === m ? c.onViolet : c.mute}>{m === "flip" ? "플래시카드" : "퀴즈"}</T>
            </Pressable>
          ))}
        </View>
        {DECKS.map(([k, l]) => <Chip key={k} label={l} on={deck === k} onPress={() => setDeck(k)} />)}
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button small label={rev ? "표현 → 뜻" : "뜻 → 표현"} onPress={() => { setRev(!rev); setFlipped(false); }} />
        <Button small label="섞기" onPress={build} />
      </View>
      <View style={{ height: 8, backgroundColor: c.line, borderRadius: 8, overflow: "hidden" }}>
        <View style={{ width: `${n ? (Math.min(i, n) / n) * 100 : 0}%`, height: "100%", backgroundColor: c.violet }} />
      </View>
      <T size={13} color={c.mute}>{done ? "" : `${i + 1} / ${n}`}{mode === "quiz" && n ? ` · 점수 ${score}` : ""}</T>

      <Pressable onPress={() => mode === "flip" && !done && setFlipped((f) => !f)} accessibilityRole="button" accessibilityLabel="카드 뒤집기"
        style={{ backgroundColor: flipped || pick || done || !cur ? c.shell : c.lav, borderRadius: 12, minHeight: 300, padding: 28, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: c.line }}>
        {done || !cur ? (
          <View style={{ alignItems: "center", gap: 8 }}>
            <T w="bold" size={30}>{n ? (mode === "quiz" ? `${score} / ${n}` : "끝!") : "카드가 없어요"}</T>
            <T color={c.mute}>{n ? "\"섞기\"를 눌러 한 번 더 해볼까요?" : deck === "due" ? "오늘 복습할 카드를 다 봤어요." : "다른 필터를 골라보세요."}</T>
          </View>
        ) : mode === "quiz" && withMeaning.length < 4 ? (
          <T w="semibold" size={20} style={{ textAlign: "center" }}>퀴즈는 뜻이 있는 표현이 4개 이상일 때 할 수 있어요</T>
        ) : (
          <View style={{ alignItems: "center", gap: 10 }}>
            {flipped || pick || rev ? (
              <T w="bold" size={flipped && !rev ? 26 : 32} style={{ textAlign: "center", letterSpacing: -0.6, lineHeight: 40 }}>{flipped ? back : front}</T>
            ) : (
              <Highlight size={34} center>{front ?? ""}</Highlight>
            )}
            {mode === "flip" && !flipped && <T color={c.mute}>눌러서 확인</T>}
            {mode === "quiz" && !pick && <T color={c.mute}>{rev ? "맞는 표현을 고르세요" : "맞는 뜻을 고르세요"}</T>}
            {(flipped || pick) && !!ex && (
              <T size={15} style={{ textAlign: "center" }}>{ex.en}{ex.ko ? <T size={14} color={c.mute}>{"\n"}{ex.ko}</T> : null}</T>
            )}
          </View>
        )}
      </Pressable>

      {!done && cur && mode === "flip" && (
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button label="헷갈려" onPress={() => grade(0)} style={{ flex: 1, backgroundColor: c.pink }} />
          <Button label="외웠어" kind="primary" onPress={() => grade(2)} style={{ flex: 1 }} />
        </View>
      )}
      {!done && cur && mode === "quiz" && withMeaning.length >= 4 && (
        <View style={{ gap: 8 }}>
          {opts.map((o, k) => {
            const right = pick && o.id === cur.id, wrong = pick === o.id && o.id !== cur.id;
            return (
              <Pressable key={o.id} disabled={!!pick} onPress={() => answer(o)} accessibilityRole="button"
                style={{ minHeight: 48, borderRadius: 10, paddingHorizontal: 16, justifyContent: "center", borderWidth: 1,
                  borderColor: right ? c.mintD : wrong ? c.pinkD : c.line, backgroundColor: right ? c.soft : wrong ? c.pink : c.shell }}>
                <T w="medium">{k + 1}. {rev ? o.phrase : meaningOf(o)}</T>
              </Pressable>
            );
          })}
          {!!pick && <Button label="다음" kind="primary" onPress={next} />}
        </View>
      )}
      {Platform.OS === "web" && (
        <T size={12} color={c.mute} style={{ textAlign: "center" }}>
          {mode === "flip" ? "스페이스바로 뒤집기 · ← 헷갈려 · → 외웠어" : "숫자 1–4로 고르기 · Enter로 다음"}
        </T>
      )}
      <T size={12} color={c.mute} style={{ textAlign: "center" }}>외웠어 = 다음 복습 간격이 늘어나요 · 헷갈려 = 10분 뒤 다시, 별표 표시</T>
    </View>
  );
}
