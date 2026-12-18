import { useEffect, useRef, useState } from "react";
import { Platform, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { Button, Chip, T } from "@/components/ui";
import { useStore } from "@/lib/store";
import { shadow, useColors } from "@/lib/theme";

const PRESETS = [["25/5", 25, 5], ["50/10", 50, 10], ["15/3", 15, 3]] as const;
const R = 52, C = 2 * Math.PI * R;

export default function Timer() {
  const c = useColors();
  const { logFocus, activity } = useStore();
  const [p, setP] = useState(0);
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const [total, setTotal] = useState(PRESETS[0][1] * 60);
  const [left, setLeft] = useState(total);
  const [running, setRunning] = useState(false);
  const end = useRef(0);

  const reset = (m: "focus" | "break", preset = p) => {
    const t = (m === "focus" ? PRESETS[preset][1] : PRESETS[preset][2]) * 60;
    setMode(m); setTotal(t); setLeft(t); setRunning(false);
  };

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const l = Math.max(0, Math.round((end.current - Date.now()) / 1000));
      setLeft(l);
      if (l === 0) {
        clearInterval(id);
        if (mode === "focus") { logFocus(PRESETS[p][1]); reset("break"); } else reset("focus");
      }
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode, p]);

  useEffect(() => {
    if (Platform.OS === "web") document.title = running ? `${fmt(left)} · ${mode === "focus" ? "집중" : "휴식"}` : "wordnerd";
  }, [left, running, mode]);

  const toggle = () => {
    if (running) setRunning(false);
    else { end.current = Date.now() + left * 1000; setRunning(true); }
  };
  const today = activity[activity.length - 1]?.focus ?? 0;
  const col = mode === "focus" ? c.violet : c.mintD;

  return (
    <View style={{ maxWidth: 520, width: "100%", alignSelf: "center", alignItems: "center", gap: 18, backgroundColor: c.shell, borderRadius: 12, padding: 28, ...shadow }}>
      <View style={{ flexDirection: "row", gap: 6 }}>
        {PRESETS.map(([l], k) => <Chip key={l} label={`${l}분`} on={p === k} onPress={() => { setP(k); reset("focus", k); }} />)}
      </View>
      <View style={{ width: 280, height: 280 }}>
        <Svg width={280} height={280} viewBox="0 0 120 120" style={{ transform: [{ rotate: "-90deg" }] }}>
          <Circle cx={60} cy={60} r={R} stroke={c.soft} strokeWidth={10} fill="none" />
          <Circle cx={60} cy={60} r={R} stroke={col} strokeWidth={10} fill="none" strokeLinecap="round" strokeDasharray={`${C}`} strokeDashoffset={C * (1 - left / total)} />
        </Svg>
        <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
          <T w="bold" size={56} style={{ lineHeight: 64, fontVariant: ["tabular-nums"] }}>{fmt(left)}</T>
          <T color={c.mute}>{mode === "focus" ? "집중" : "휴식"}</T>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
        <Button label={running ? "일시정지" : "시작"} kind="primary" onPress={toggle} style={{ minWidth: 130 }} />
        <Button label="처음부터" onPress={() => reset(mode)} style={{ backgroundColor: c.soft }} />
        <Button label="건너뛰기" onPress={() => reset(mode === "focus" ? "break" : "focus")} style={{ backgroundColor: c.soft }} />
      </View>
      <T size={13} color={c.mute}>오늘 집중 {today}회</T>
    </View>
  );
}

function fmt(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
