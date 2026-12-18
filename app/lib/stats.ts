import type { Day, Word } from "./store";
import { isDue, statusOf } from "./srs";

const active = (d?: Day) => !!d && d.reviews + d.added + d.focus > 0;

/** Consecutive active days ending today (or yesterday, if today has nothing yet). */
export function streak(days: Day[]): number {
  let i = days.length - 1;
  if (i >= 0 && !active(days[i])) i--;
  let n = 0;
  while (i >= 0 && active(days[i])) { n++; i--; }
  return n;
}

function parseDay(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Monday..Sunday of the current week, joined with activity rows. */
export function week(days: Day[]): { label: string; day: string; isToday: boolean; data?: Day }[] {
  const todayStr = days[days.length - 1]?.day;
  const today = todayStr ? parseDay(todayStr) : new Date();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const byDay = new Map(days.map((d) => [d.day, d]));
  return ["월", "화", "수", "목", "금", "토", "일"].map((label, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return { label, day: key, isToday: key === todayStr, data: byDay.get(key) };
  });
}

export function counts(words: Word[]) {
  let fresh = 0, learning = 0, known = 0, starred = 0, due = 0;
  for (const w of words) {
    const s = statusOf(w);
    if (s === "new") fresh++; else if (s === "known") known++; else learning++;
    if (w.starred) starred++;
    if (isDue(w)) due++;
  }
  return { total: words.length, fresh, learning, known, starred, due };
}
