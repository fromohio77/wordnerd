// Spaced repetition, SM-2 style.
// grade: 0 again (헷갈려 / wrong answer), 1 hard, 2 good (외웠어 / right answer), 3 easy.

export type SrsState = {
  ease: number;
  interval_days: number;
  reps: number;
  lapses: number;
  due_at: string;
};

const DAY = 86_400_000;

export function schedule(s: SrsState, grade: 0 | 1 | 2 | 3, now = new Date()): SrsState {
  if (grade === 0) {
    return {
      ease: Math.max(1.3, s.ease - 0.2),
      interval_days: 0,
      reps: 0,
      lapses: s.lapses + 1,
      due_at: new Date(now.getTime() + 10 * 60_000).toISOString(), // see it again in 10 minutes
    };
  }
  const q = grade + 2; // 3, 4, 5 on the SM-2 scale
  const ease = Math.max(1.3, s.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  const reps = s.reps + 1;
  let interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(Math.max(1, s.interval_days) * ease);
  if (grade === 1) interval = Math.max(1, Math.round(interval * 0.6));
  if (grade === 3) interval = Math.round(interval * 1.3);
  return { ease, interval_days: interval, reps, lapses: s.lapses, due_at: new Date(now.getTime() + interval * DAY).toISOString() };
}

export type Status = "new" | "learning" | "known";

/** Shown labels: 새로 (never reviewed), 학습 중, 외웠음 (interval of a week or more). */
export function statusOf(w: { reps: number; lapses: number; interval_days: number }): Status {
  if (w.reps === 0 && w.lapses === 0) return "new";
  return w.interval_days >= 7 ? "known" : "learning";
}

export function isDue(w: { due_at: string }, now = new Date()): boolean {
  return new Date(w.due_at).getTime() <= now.getTime();
}
