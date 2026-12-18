// POST /functions/v1/enrich   { text: string, memo?: string }   add one or many expressions
//                              { word_id: string }               fill in a saved word that has no catalog entry yet
// Adds one or many expressions to the signed-in user's list.
//
// For each parsed line:
//   1. catalog lookup (exact normalized match, then trigram fuzzy match)       -> source "catalog"
//   2. if missing and an LLM key is configured: one batched LLM call,
//      result written to the shared catalog (global cache) with an embedding  -> source "llm"
//   3. otherwise the word is saved with only the user's own meaning           -> source "none"
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { admin, cors, currentUser, embed, embeddingText, json } from "../_shared/clients.ts";
import { normalizePhrase, parseLines, splitMeaning } from "../_shared/parse.ts";
import { generateEntries, llmConfigured } from "../_shared/llm.ts";

const MAX_LINES = 50;
const LLM_BATCH = 10;
const DAILY_LLM_CALLS = Number(Deno.env.get("LLM_DAILY_CALLS_PER_USER") ?? "20");

type Exp = { id: number; phrase: string; meaning_ko: string | null };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const user = await currentUser(req);
  if (!user) return json({ error: "unauthorized" }, 401);

  let body: { text?: string; memo?: string; word_id?: string };
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  const db = admin();

  // refill mode: one existing word of this user
  let refill: { id: string; phrase: string; meaning: string | null } | null = null;
  if (body.word_id) {
    const { data } = await db.from("user_words").select("id, phrase, meaning").eq("id", body.word_id).eq("user_id", user.id).maybeSingle();
    if (!data) return json({ error: "not_found" }, 404);
    refill = data;
    // words saved before "phrase (뜻)" was understood: split them now
    if (refill && !refill.meaning) {
      const sp = splitMeaning(refill.phrase);
      if (sp.meaning) {
        await db.from("user_words").update({ phrase: sp.phrase, meaning: sp.meaning }).eq("id", refill.id);
        refill = { ...refill, phrase: sp.phrase, meaning: sp.meaning };
      }
    }
  }
  const items = refill ? [{ phrase: refill.phrase, meaning: refill.meaning ?? "" }] : parseLines(String(body.text ?? "")).slice(0, MAX_LINES);
  if (items.length === 0) return json({ error: "empty" }, 400);
  const memo = items.length === 1 ? String(body.memo ?? "").slice(0, 500) : "";

  const found = new Map<string, Exp>();
  const source = new Map<string, "catalog" | "llm" | "none">();

  // 1. catalog
  await Promise.all(items.map(async (it) => {
    const { data } = await db.rpc("lookup_expression", { q: it.phrase });
    const hit = (data as Exp[] | null)?.[0];
    if (hit) { found.set(it.phrase, hit); source.set(it.phrase, "catalog"); }
  }));

  // 2. LLM fallback for misses (operator key, per-user daily budget)
  let misses = items.filter((it) => !found.has(it.phrase)).map((it) => it.phrase);
  if (misses.length && llmConfigured()) {
    const day = new Date().toISOString().slice(0, 10);
    const { data: usage } = await db.from("llm_usage").select("calls").eq("user_id", user.id).eq("day", day).maybeSingle();
    let calls = usage?.calls ?? 0;
    for (let i = 0; i < misses.length && calls < DAILY_LLM_CALLS; i += LLM_BATCH) {
      const batch = misses.slice(i, i + LLM_BATCH);
      const entries = await generateEntries(batch);
      calls++;
      for (const [j, e] of entries.entries()) {
        const phrase = batch[j];
        if (!e || !String(e.meaning_ko ?? "").trim()) continue;
        const row = {
          phrase,
          norm: normalizePhrase(phrase),
          meaning_ko: String(e.meaning_ko).slice(0, 120),
          nuance_ko: String(e.nuance_ko ?? "").slice(0, 300),
          definition_en: String(e.definition_en ?? "").slice(0, 300),
          source: "llm",
          embedding: await embed(embeddingText(phrase, e.definition_en)),
        };
        const { data: ins } = await db.from("expressions").upsert(row, { onConflict: "norm" }).select("id, phrase, meaning_ko").single();
        if (!ins) continue;
        const ex = (e.examples ?? []).slice(0, 3).filter((x) => x?.en).map((x) => ({
          expression_id: ins.id, en: String(x.en).slice(0, 400), ko: String(x.ko ?? "").slice(0, 400), source: "llm",
        }));
        if (ex.length) await db.from("examples").upsert(ex, { onConflict: "expression_id,en", ignoreDuplicates: true });
        found.set(phrase, ins as Exp);
        source.set(phrase, "llm");
      }
    }
    await db.from("llm_usage").upsert({ user_id: user.id, day, calls });
    misses = items.filter((it) => !found.has(it.phrase)).map((it) => it.phrase);
  }
  for (const p of misses) source.set(p, "none");

  if (refill) {
    const exp = found.get(refill.phrase);
    if (exp) {
      await db.from("user_words").update({ expression_id: exp.id, meaning: refill.meaning || exp.meaning_ko }).eq("id", refill.id);
    }
    return json({ refilled: Boolean(exp), source: source.get(refill.phrase), phrase: refill.phrase, meaning: refill.meaning });
  }

  // 3. save to the user's list (existing entries are left as they are)
  const rows = items.map((it) => {
    const exp = found.get(it.phrase);
    return {
      user_id: user.id,
      phrase: it.phrase,
      expression_id: exp?.id ?? null,
      meaning: it.meaning || exp?.meaning_ko || null,
      memo,
    };
  });
  const { data: saved, error } = await db.from("user_words")
    .upsert(rows, { onConflict: "user_id,phrase", ignoreDuplicates: true })
    .select("id, phrase");
  if (error) return json({ error: error.message }, 500);

  return json({
    added: saved?.length ?? 0,
    skipped: items.length - (saved?.length ?? 0),
    items: items.map((it) => ({ phrase: it.phrase, source: source.get(it.phrase) })),
  });
});
