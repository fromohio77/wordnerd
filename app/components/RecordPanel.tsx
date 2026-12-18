import { router } from "expo-router";
import { Pressable, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useStore } from "@/lib/store";
import { counts, week } from "@/lib/stats";
import { useColors } from "@/lib/theme";
import { Icon, IconName } from "./Icon";
import { Box, H2, T } from "./ui";

/** "내 기록": progress, this week, daily goal, review stats, today's tasks. */
export function RecordPanel({ onNavigate }: { onNavigate?: () => void }) {
  const c = useColors();
  const { words, activity, goal, setGoal } = useStore();
  const k = counts(words);
  const today = activity[activity.length - 1] ?? { day: "", reviews: 0, added: 0, focus: 0 };
  const wk = week(activity);
  const pct = k.total ? Math.round((k.known / k.total) * 100) : 0;
  const maxR = Math.max(goal, ...wk.map((d) => d.data?.reviews ?? 0));
  const R = 42, C = 2 * Math.PI * R, g = Math.min(1, today.reviews / goal);

  const go = (href: "/cards" | "/list" | "/timer") => { onNavigate?.(); router.navigate(href); };
  const tasks: { icon: IconName; title: string; sub: string; done: boolean; href: "/cards" | "/list" | "/timer" }[] = [
    { icon: "cards", title: `복습 카드 ${Math.min(today.reviews, goal)}/${goal}`, sub: `오늘 복습할 카드 ${k.due}개`, done: today.reviews >= goal, href: "/cards" },
    { icon: "star", title: `헷갈리는 표현 ${k.starred}개`, sub: "별표한 표현 다시 보기", done: k.total > 0 && k.starred === 0, href: "/cards" },
    { icon: "pen", title: "새 표현 추가", sub: `오늘 ${today.added}개 추가함`, done: today.added > 0, href: "/list" },
    { icon: "timer", title: "집중 타이머 1회", sub: `오늘 ${today.focus}회 완료`, done: today.focus > 0, href: "/timer" },
  ];

  return (
    <View style={{ gap: 16 }}>
      <Box>
        <H2>진행 상황</H2>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6, marginBottom: 10 }}>
          <T w="bold" size={28}>{k.known}</T>
          <T size={13} color={c.mute}>/ {k.total}개 외웠어요 · {pct}%</T>
        </View>
        <View style={{ height: 8, backgroundColor: c.shell, borderRadius: 8, overflow: "hidden" }}>
          <View style={{ width: `${pct}%`, height: "100%", backgroundColor: c.violet, borderRadius: 8 }} />
        </View>
        <View style={{ flexDirection: "row", gap: 14, flexWrap: "wrap", marginTop: 12 }}>
          {[["새로", k.fresh, c.mintD], ["학습 중", k.learning, c.creamD], ["외웠음", k.known, c.violet], ["헷갈림", k.starred, c.pinkD]].map(([l, n, col]) => (
            <View key={String(l)} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: String(col) }} />
              <T size={13} color={c.mute}>{l} <T w="semibold" size={13}>{n}</T></T>
            </View>
          ))}
        </View>
      </Box>

      <Box>
        <H2>이번 주</H2>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          {wk.map((d) => {
            const on = !!d.data && d.data.reviews + d.data.added + d.data.focus > 0;
            return (
              <View key={d.day} style={{ alignItems: "center", gap: 6 }}>
                <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center",
                  backgroundColor: on ? c.violet : c.shell, borderWidth: 1.5, borderColor: on || d.isToday ? c.violet : c.line }}>
                  {on && <Icon name="check" size={14} color={c.onViolet} strokeWidth={2.6} />}
                </View>
                <T size={12} w={d.isToday ? "semibold" : "regular"} color={d.isToday ? c.ink : c.mute}>{d.label}</T>
              </View>
            );
          })}
        </View>
      </Box>

      <Box>
        <H2>오늘의 목표</H2>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
          <View style={{ width: 96, height: 96 }}>
            <Svg width={96} height={96} viewBox="0 0 100 100" style={{ transform: [{ rotate: "-90deg" }] }}>
              <Circle cx={50} cy={50} r={R} stroke={c.shell} strokeWidth={11} fill="none" />
              <Circle cx={50} cy={50} r={R} stroke={c.violet} strokeWidth={11} fill="none" strokeLinecap="round"
                strokeDasharray={`${C}`} strokeDashoffset={C * (1 - g)} />
            </Svg>
            <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
              <T w="bold" size={20}>{today.reviews}</T>
              <T size={11} color={c.mute}>/{goal}</T>
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <T w="semibold">하루 복습 목표</T>
            <T size={13} color={c.mute}>{today.reviews >= goal ? "오늘 목표 달성!" : `앞으로 ${goal - today.reviews}개 남았어요`}</T>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 }}>
              <Stepper label="−" onPress={() => setGoal(goal - (goal > 10 ? 5 : 1))} />
              <T w="semibold" style={{ minWidth: 42, textAlign: "center" }}>{goal}개</T>
              <Stepper label="+" onPress={() => setGoal(goal + (goal >= 10 ? 5 : 1))} />
            </View>
          </View>
        </View>
      </Box>

      <Box>
        <H2>복습 통계</H2>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8, marginBottom: 12 }}>
          <T w="bold" size={26}>{wk.reduce((a, d) => a + (d.data?.reviews ?? 0), 0)}회</T>
          <T size={13} color={c.mute}>이번 주 복습</T>
        </View>
        <View style={{ flexDirection: "row", gap: 8, height: 140, alignItems: "flex-end" }}>
          {wk.map((d) => {
            const v = d.data?.reviews ?? 0;
            return (
              <View key={d.day} style={{ flex: 1, height: "100%", gap: 6 }}>
                <View style={{ flex: 1, backgroundColor: c.shell, borderRadius: 10, overflow: "hidden", justifyContent: "flex-end" }}>
                  <View style={{ height: `${(v / maxR) * 100}%`, backgroundColor: d.isToday ? c.violet : c.lav, borderRadius: 10 }} />
                </View>
                <T size={11} color={d.isToday ? c.ink : c.mute} style={{ textAlign: "center" }}>{d.label}</T>
              </View>
            );
          })}
        </View>
      </Box>

      <Box>
        <H2>오늘 할 일</H2>
        <View style={{ gap: 8 }}>
          {tasks.map((t) => (
            <Pressable key={t.title} onPress={() => go(t.href)} accessibilityRole="link"
              style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 16, backgroundColor: c.shell }}>
              <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.lav, alignItems: "center", justifyContent: "center" }}>
                <Icon name={t.icon} size={18} color={c.violet} />
              </View>
              <View style={{ flex: 1 }}>
                <T w="semibold" size={14} style={t.done ? { textDecorationLine: "line-through", opacity: 0.55 } : undefined}>{t.title}</T>
                <T size={12} color={c.mute}>{t.sub}</T>
              </View>
              <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center",
                backgroundColor: t.done ? c.mintD : "transparent", borderWidth: 1.5, borderColor: t.done ? c.mintD : c.line }}>
                {t.done && <Icon name="check" size={12} color="#fff" strokeWidth={2.8} />}
              </View>
            </Pressable>
          ))}
        </View>
      </Box>
    </View>
  );
}

function Stepper({ label, onPress }: { label: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label === "+" ? "목표 늘리기" : "목표 줄이기"}
      style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: c.shell, alignItems: "center", justifyContent: "center" }}>
      <T w="semibold">{label}</T>
    </Pressable>
  );
}
