// POST /functions/v1/recommend   { refresh?: boolean, k?: number }
// Content-based recommendations (no LLM):
//   1. candidates  = nearest catalog neighbours of each saved expression (pgvector, gte-small)
//   2. relevance   = cosine similarity x starred boost x difficulty fit (corpus frequency vs. the user's level)
//   3. re-rank     = MMR, so the picks are not three near-synonyms
//   4. cold start  = common expressions when the user has no catalog-linked words yet
// One set per user per day is cached in public.recommendations; each shown item is logged
// in public.rec_events (shown / saved / dismissed) for offline evaluation and future CF.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { admin, cors, currentUser, json } from "../_shared/clients.ts";

type Cand = {
  id: number; phrase: string; meaning_ko: string; nuance_ko: string | null;
  freq_per_million: number | null; embedding: string | number[]; score: number; because: string | null;
};

const LAMBDA = 0.7; // MMR: relevance vs. diversity

function vec(v: string | number[]): number[] {
  return Array.isArray(v) ? v : JSON.parse(v);
}
function cos(a: number[], b: number[]): number {
  let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s; // embeddings are normalized
}
function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b), m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
/** 1 when the candidate is about as common as what the user already saves, lower when far off. */
function difficultyFit(freq: number | null, level: number | null): number {
  if (freq == null || level == null) return 1;
  const d = Math.abs(Math.log10(freq + 0.01) - Math.log10(level + 0.01));
  return Math.exp(-0.6 * d);
}
function today(tz: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const user = await currentUser(req);
  if (!user) return json({ error: "unauthorized" }, 401);
  const body = await req.json().catch(() => ({}));
  const k = Math.min(Math.max(Number(body.k ?? 3), 1), 10);

  const db = admin();
  const { data: st } = await db.from("settings").select("timezone").eq("user_id", user.id).maybeSingle();
  const day = today(st?.timezone ?? "Asia/Seoul");

  if (!body.refresh) {
    const { data: cached } = await db.from("recommendations").select("items").eq("user_id", user.id).eq("day", day).maybeSingle();
    if (cached) return json({ day, items: cached.items, cached: true });
  }

  // candidates
  let { data: cands } = await db.rpc("recommend_candidates", { p_user: user.id });
  let strategy = "content";
  if (!cands || cands.length < k) {
    const { data: pop } = await db.rpc("popular_candidates", { p_user: user.id });
    const have = new Set((cands ?? []).map((c: Cand) => c.id));
    cands = [...(cands ?? []), ...((pop ?? []) as Cand[]).filter((c) => !have.has(c.id))];
    if (!have.size) strategy = "popular";
  }
  const list = (cands ?? []) as Cand[];
  if (!list.length) return json({ day, items: [], strategy: "empty" });

  // user's level = median corpus frequency of saved, catalog-linked expressions
  const { data: mine } = await db.from("user_words").select("expressions(freq_per_million)").eq("user_id", user.id);
  const level = median(((mine ?? []) as { expressions: { freq_per_million: number | null } | null }[])
    .map((r) => r.expressions?.freq_per_million).filter((x): x is number => typeof x === "number"));

  const scored = list.map((c) => ({
    ...c,
    v: vec(c.embedding),
    rel: strategy === "popular" ? 1 : c.score * (0.75 + 0.25 * difficultyFit(c.freq_per_million, level)),
  }));

  // MMR re-ranking
  const picked: typeof scored = [];
  const pool = [...scored];
  while (picked.length < k && pool.length) {
    let bi = 0, best = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const red = picked.length ? Math.max(...picked.map((p) => cos(pool[i].v, p.v))) : 0;
      const m = LAMBDA * pool[i].rel - (1 - LAMBDA) * red;
      if (m > best) { best = m; bi = i; }
    }
    picked.push(pool.splice(bi, 1)[0]);
  }

  // one example per pick (prefer real corpus sentences over generated ones)
  const ids = picked.map((p) => p.id);
  const { data: exs } = await db.from("examples").select("expression_id, en, ko, source, source_ref").in("expression_id", ids);
  const exampleFor = (id: number) => {
    const xs = (exs ?? []).filter((e) => e.expression_id === id);
    return xs.find((e) => e.source === "tatoeba") ?? xs.find((e) => e.source === "manual") ?? xs[0] ?? null;
  };

  const items = picked.map((p) => ({
    expression_id: p.id,
    phrase: p.phrase,
    meaning_ko: p.meaning_ko,
    nuance_ko: p.nuance_ko,
    example: exampleFor(p.id),
    because: p.because,
    score: Math.round(p.rel * 1000) / 1000,
  }));

  await db.from("recommendations").upsert({ user_id: user.id, day, items });
  await db.from("rec_events").insert(items.map((i) => ({ user_id: user.id, expression_id: i.expression_id, action: "shown" })));
  return json({ day, items, strategy, cached: false });
});
