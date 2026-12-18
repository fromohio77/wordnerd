import { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Pressable, ScrollView, ScrollViewInstance, View } from "react-native";
import { isDue } from "@/lib/srs";
import { meaningOf, useStore, Word } from "@/lib/store";
import { useColors } from "@/lib/theme";
import { IconButton, H2, T } from "./ui";

/** 복습 카드: due and starred expressions first, auto-advancing every 4.5 s. */
export function ReviewCarousel() {
  const c = useColors();
  const { words, loading } = useStore();
  const [w, setW] = useState(0);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduce, setReduce] = useState(false);
  const ref = useRef<ScrollViewInstance>(null);

  const list = useMemo(() => {
    const pri = (x: Word) => (x.starred ? 0 : isDue(x) ? 1 : 2);
    return [...words].sort((a, b) => pri(a) - pri(b) || a.due_at.localeCompare(b.due_at)).slice(0, 15);
  }, [words]);

  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setReduce); }, []);
  const go = (n: number) => {
    if (!list.length || !w) return;
    const k = (n + list.length) % list.length;
    setI(k);
    ref.current?.scrollTo({ x: k * w, animated: true });
  };
  useEffect(() => {
    if (paused || reduce || list.length < 2) return;
    const t = setInterval(() => go(i + 1), 4500);
    return () => clearInterval(t);
  });

  return (
    <View style={{ marginBottom: 28 }}>
      <H2 right={<View style={{ flexDirection: "row", gap: 6 }}>
        <IconButton name="left" label="이전 카드" onPress={() => go(i - 1)} />
        <IconButton name="right" label="다음 카드" onPress={() => go(i + 1)} />
      </View>}>복습 카드</H2>
      <Pressable onHoverIn={() => setPaused(true)} onHoverOut={() => setPaused(false)} onPressIn={() => setPaused(true)} onPressOut={() => setPaused(false)}
        style={{ backgroundColor: c.lav, borderRadius: 28, padding: 18 }} onLayout={(e) => setW(e.nativeEvent.layout.width - 36)}>
        {!list.length ? (
          <View style={{ backgroundColor: c.shell, borderRadius: 22, padding: 28 }}>
            <T w="semibold" size={20}>{loading ? "불러오는 중…" : "첫 표현을 추가해 보세요"}</T>
            <T color={c.mute}>저장한 표현이 여기서 하나씩 넘어가요.</T>
          </View>
        ) : (
          <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => w && setI(Math.round(e.nativeEvent.contentOffset.x / w))}
            style={{ borderRadius: 22 }}>
            {list.map((x) => {
              const ex = x.expressions?.examples?.[0];
              return (
                <View key={x.id} style={{ width: w || 300, flexDirection: (w || 300) > 640 ? "row" : "column", gap: 12 }}>
                  <View style={{ flex: 1, backgroundColor: c.shell, borderRadius: 22, padding: 24, minHeight: 140, alignItems: "center", justifyContent: "center" }}>
                    <T w="bold" size={26} style={{ textAlign: "center", letterSpacing: -0.6, lineHeight: 32 }}>{x.phrase}</T>
                  </View>
                  <View style={{ flex: 1.8, backgroundColor: c.shell, borderRadius: 22, padding: 22, gap: 6, justifyContent: "center" }}>
                    <T w="semibold" size={17}>{meaningOf(x) || "뜻 없음"}</T>
                    {!!ex && <T size={15}>{ex.en}{"\n"}<T size={14} color={c.mute}>{ex.ko}</T></T>}
                    {!!x.expressions?.nuance_ko && <T size={13} color={c.mute}>{x.expressions.nuance_ko}</T>}
                  </View>
                </View>
              );
            })}
          </ScrollView>
        )}
        {list.length > 1 && (
          <View style={{ flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 14 }}>
            {list.map((x, k) => (
              <View key={x.id} style={{ height: 7, width: k === i ? 22 : 7, borderRadius: 4, backgroundColor: k === i ? c.violet : c.shell }} />
            ))}
          </View>
        )}
      </Pressable>
    </View>
  );
}
