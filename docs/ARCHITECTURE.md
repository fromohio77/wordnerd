# wordnerd architecture

## 1. Overall structure

| Layer | Tech | Role |
|---|---|---|
| Client | Expo SDK 58 (React Native + react-native-web), expo-router | iOS app and website from one codebase. Sidebar on wide screens, bottom tabs on phones |
| Auth | Supabase Auth (6-digit email code) | Same flow on iOS and web, no deep links |
| DB | Supabase Postgres + pgvector + pg_trgm | Shared catalog (expressions, examples) + per-user data (separated with RLS) |
| Server logic | Supabase Edge Functions (Deno) | `enrich` (auto-fill), `recommend` (recommendations) |
| Embeddings | `gte-small` (384 dims) | Same model in the Edge Runtime (`Supabase.ai.Session`) and the Python pipeline (`Supabase/gte-small`) |
| Data pipeline | Python (spaCy, sentence-transformers, psycopg) | Wiktionary + Tatoeba → catalog → DB |

**Principle: shared data is built once and reused by every user; per-user data is only visible to that user.**
- `expressions`, `examples`: anyone can read, only the server (service role) can write
- `user_words`, `reviews`, `saved_sentences`, `settings`, `focus_sessions`, `rec_events`: each user can access only their own rows (`user_id = auth.uid()`)

## 2. Adding an expression (meaning/example auto-fill)

Decided Dec 2026: save first, fill in the background; free sources only on the free plan; LLM only on a future paid plan; a meaning a user types is kept in their own list only.

```
App: "추가"
  └▶ enrich (Edge Function, synchronous, < 300 ms)
       1) parseLines → splitMeaning ("phrase: 뜻", "phrase (뜻)", "phrase - 뜻")
       2) normalize + placeholder folding ("at 3pm" / "at XXpm" → "at [time]")
       3) catalog lookup (exact → trigram ≥ 0.55)
            hit  → user_words row saved with expression_id, status = 'done'
            miss → user_words row saved with status = 'filling', and one job sent to the queue
                   (one job per normalized phrase: a second user adding the same phrase joins the same job)

Queue: Supabase Queues (pgmq) "enrich_jobs"
  └▶ enrich-worker (Edge Function) — invoked right after enqueue, and by Supabase Cron every minute for retries
       for each job, cheapest source first, stop when enough is found:
         a) Wiktionary REST  /api/rest_v1/page/definition/{term}   English definitions + examples   (CC BY-SA, cache OK with attribution)
         b) Tatoeba API (api.tatoeba.org, not the deprecated api_v0)  real sentences with Korean translations (CC BY)
         c) Merriam-Webster Learner's  — free key is NON-COMMERCIAL only, 1,000 queries/day:
               shown live to the requesting user only, never written to the shared catalog; switched off if the app goes commercial
         d) LLM (Korean meaning + nuance, grounded on a/b output) — only when the user's plan = 'pro' and the monthly budget has room
       write: expressions (source = wiktionary / tatoeba / llm, source_url), examples, embedding
       then:  user_words.expression_id set, status = 'done' (or 'not_found' after all sources miss)
       failures: retried up to 3 times with backoff, then moved to enrich_dead for a look

App: subscribed to its own user_words rows via Supabase Realtime → "채우는 중…" turns into the meaning without a reload
```

What the user sees per outcome:
| Outcome | Meaning column |
|---|---|
| catalog hit | Korean meaning + nuance |
| Wiktionary/Tatoeba hit, free plan | English definition, plus Korean-translated real sentences in the example column; "뜻 직접 적기" link |
| nothing found | "사전에 없어요 · 뜻 직접 적기" |
| pro plan | Korean meaning + nuance from the LLM, cached in the shared catalog so every later user gets it free |

Not used, and why:
- **Naver Dictionary**: the current Naver search API (developers.naver.com / NAVER API HUB) offers encyclopedia search, not the English–Korean dictionary; scraping dic.naver.com is against its terms.
- **Merriam-Webster in the shared catalog**: the free licence is for non-commercial use; storing and redistributing its text needs a commercial licence.
- **Papago (machine translation of English definitions)**: paid per character — a candidate for the pro plan alongside the LLM.

Quality and safety:
- A user's own meaning (pencil) is stored on their `user_words` row only — it never enters the shared catalog.
- Every catalog entry shows a source badge (사전 / 예문 DB / AI). A "뜻이 이상해요" report on an entry puts it under review after a few reports.
- Wikimedia asks API clients to send an identifying User-Agent; the worker sends `wordnerd/1.0 (contact email)` and caches results so the same term is never fetched twice.
- Cost guard: `llm_usage` per-user daily cap + an app-wide monthly budget row; when exceeded, step d is skipped and the job ends as a free-plan result.

Schema changes this needs: `user_words.status` (`done|filling|not_found`), `user_words.definition_en` (for MW results that may not be cached), `settings.plan` (`free|pro`), `enrich_jobs` queue + `enrich_dead`, `catalog_reports`.

## 3. Recommendations: content-based + MMR

No LLM. Logic in `supabase/functions/recommend` and the SQL `recommend_candidates()`.

1. **Embeddings**: each catalog expression is embedded as `"phrase: English definition"` → vector (384 dims), with an HNSW index.
2. **Multi-interest candidates**: for each of the user's 30 most recent saved expressions (starred ones first, ×1.15 weight), take the 15 nearest neighbours by cosine similarity. Each candidate keeps its highest score and **the saved expression it came from** (shown in the UI as "'X'와 비슷해요"). Averaging everything into one centroid tends to blur different interests, so each saved expression is used as its own seed.
3. **Exclusions**: expressions already saved, and ones shown or dismissed in the last 14 days.
4. **Difficulty fit**: compare the candidate's corpus frequency (`freq_per_million`) with the median frequency of the user's saved expressions on a log scale → `relevance = similarity × (0.75 + 0.25 × fit)`.
5. **MMR re-ranking** (λ = 0.7): so you don't get three synonyms in a row, pick the next one by relevance minus similarity to what's already picked.
6. **Cold start**: if there are no catalog-linked saved expressions yet, the most frequent expressions.
7. **Cache and logs**: one set per user per day in `recommendations`. `rec_events` records shown/saved/dismissed.

**Evaluation and next steps**: once `rec_events` builds up, you can measure the save rate (saved / shown). With enough users, you can train collaborative filtering on save sequences with **item2vec** (the same idea as a song-recommendation Word2Vec: session → song sequence becomes user → expression-save sequence) or implicit ALS, and blend it with content-based scores.

## 4. Real sentences

- Source: Tatoeba English sentences that have Korean translations. `build_examples.py` matches catalog expressions against sentences **on spaCy lemmas**.
  - Placeholder words (someone/something/one's) match 1–3 arbitrary tokens → "take **your** word for it", "put it past **her**" also match.
  - Patterns with fewer than 2 concrete words are discarded (too many false matches).
- Because the sentences are stored exactly as they appear in the corpus, they're **real sentences that exist**. Each sentence's page link and license are shown with it.
- The home "실제로 쓰인 문장" box shows a random pick of Tatoeba examples for the user's expressions; ＋ saves one to `saved_sentences` (예문 Library). The Library also takes sentences you type in yourself (with a link or a source note like "넷플 Suits").
- The number of matches doubles as frequency (`freq.json` → `freq_per_million`), used for difficulty in recommendations.

## 5. Review: SM-2

`app/lib/srs.ts`. 헷갈려 / wrong quiz answer = grade 0 → see it again in 10 minutes, star on. 외웠어 / right answer = grade 2 → interval grows 1 day → 3 days → interval × ease. Interval ≥ 7 days counts as "외웠음". Each review is logged in `reviews`, which also powers the streak, weekly chart and daily goal (`my_activity()` RPC, grouped in the user's time zone).

## 6. Data sources and licenses (check before launch)

| Data | License | Handling in the app |
|---|---|---|
| Wiktionary (via kaikki.org Wiktextract) | CC BY-SA | Source URL kept per expression (`source_url`). If you change and redistribute definitions, ShareAlike applies → check before a commercial launch |
| Tatoeba sentences | CC BY 2.0 FR | Sentence page link + license shown next to each example |
| Pretendard font | SIL OFL 1.1 | `app/assets/fonts/PRETENDARD-LICENSE.txt` |
| Merriam-Webster API | Free for non-commercial use, 1,000 queries/day per key | Shown live only, never stored in the shared catalog; needs a commercial licence before a paid launch |
| LLM-generated text | Under the API provider's terms | Pro plan only. Marked `source='llm'`, can be reviewed and replaced |

News/subtitle corpora (e.g. OpenSubtitles) can be added once licensing is confirmed.

## 7. Security notes

- The `service_role` key exists only in Edge Function secrets and on the pipeline machine. The app contains only the anon (publishable) key.
- Catalog-writing RPCs (`lookup_expression`, `recommend_candidates`, `popular_candidates`) have execute revoked from clients and are called only from Edge Functions.
- The LLM key exists only as an Edge Function secret; per-user daily call cap.
