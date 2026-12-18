-- wordnerd: initial schema
-- Shared catalog (expressions, examples) + per-user data (words, reviews, settings).
-- Embeddings: Supabase/gte-small (384 dims), mean-pooled + normalized.

create extension if not exists vector with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-------------------------------------------------------------------------------
-- Shared catalog: one row per expression, shared by every user (global cache).
-------------------------------------------------------------------------------
create table public.expressions (
  id               bigint generated always as identity primary key,
  phrase           text not null,                 -- display form, e.g. "I wouldn't put it past him"
  norm             text not null unique,          -- normalized key, see public.normalize_phrase()
  meaning_ko       text,                          -- short Korean meaning
  nuance_ko        text,                          -- one sentence on register / when to use
  definition_en    text,                          -- English gloss (used for embeddings)
  freq_per_million real,                          -- corpus frequency, difficulty proxy (null = unknown)
  source           text not null check (source in ('wiktionary','manual','llm')),
  source_url       text,
  embedding        extensions.vector(384),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index expressions_norm_trgm on public.expressions using gin (norm extensions.gin_trgm_ops);
create index expressions_embedding_hnsw on public.expressions using hnsw (embedding extensions.vector_cosine_ops);

create table public.examples (
  id            bigint generated always as identity primary key,
  expression_id bigint not null references public.expressions on delete cascade,
  en            text not null,
  ko            text,
  source        text not null check (source in ('tatoeba','manual','llm')),
  source_ref    text,          -- e.g. https://tatoeba.org/en/sentences/show/123
  license       text,          -- e.g. CC BY 2.0 FR
  created_at    timestamptz not null default now(),
  unique (expression_id, en)
);
create index examples_expression on public.examples (expression_id);

-- Same normalization in SQL, TypeScript (supabase/functions/_shared/parse.ts) and Python (pipeline/common.py).
create or replace function public.normalize_phrase(p text)
returns text language sql immutable as $$
  select regexp_replace(
           regexp_replace(
             lower(translate(trim(p), '‘’“”', '''''""')),
             '\s+', ' ', 'g'),
           '[\s\.\!\?,;:]+$', '')
$$;

-------------------------------------------------------------------------------
-- Per-user data
-------------------------------------------------------------------------------
create table public.user_words (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users on delete cascade,
  expression_id    bigint references public.expressions on delete set null,
  phrase           text not null,
  meaning          text,                 -- the user's own meaning wins over the catalog's
  memo             text not null default '',
  starred          boolean not null default false,   -- "헷갈림" star
  -- spaced repetition (SM-2)
  ease             real not null default 2.5,
  interval_days    integer not null default 0,
  reps             integer not null default 0,
  lapses           integer not null default 0,
  due_at           timestamptz not null default now(),
  last_reviewed_at timestamptz,
  created_at       timestamptz not null default now(),
  unique (user_id, phrase)
);
create index user_words_user_due on public.user_words (user_id, due_at);

create table public.reviews (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  word_id     uuid not null references public.user_words on delete cascade,
  grade       smallint not null check (grade between 0 and 3),  -- 0 again, 1 hard, 2 good, 3 easy
  mode        text not null check (mode in ('flip','quiz')),
  reviewed_at timestamptz not null default now()
);
create index reviews_user_time on public.reviews (user_id, reviewed_at);

create table public.focus_sessions (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  minutes    integer not null check (minutes between 1 and 180),
  ended_at   timestamptz not null default now()
);
create index focus_user_time on public.focus_sessions (user_id, ended_at);

create table public.settings (
  user_id      uuid primary key default auth.uid() references auth.users on delete cascade,
  daily_goal   integer not null default 10 check (daily_goal between 1 and 200),
  display_name text,
  timezone     text not null default 'Asia/Seoul'
);

-- Recommendation cache (one set per user per day) and interaction log (for evaluation and, later, collaborative filtering).
create table public.recommendations (
  user_id  uuid not null references auth.users on delete cascade,
  day      date not null,
  items    jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);
create table public.rec_events (
  id            bigint generated always as identity primary key,
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  expression_id bigint not null references public.expressions on delete cascade,
  action        text not null check (action in ('shown','saved','dismissed')),
  at            timestamptz not null default now()
);
create index rec_events_user on public.rec_events (user_id, at);

-- LLM fallback budget per user per day (enforced in the enrich function).
create table public.llm_usage (
  user_id uuid not null references auth.users on delete cascade,
  day     date not null,
  calls   integer not null default 0,
  primary key (user_id, day)
);

-------------------------------------------------------------------------------
-- Row level security
-------------------------------------------------------------------------------
alter table public.expressions     enable row level security;
alter table public.examples        enable row level security;
alter table public.user_words      enable row level security;
alter table public.reviews         enable row level security;
alter table public.focus_sessions  enable row level security;
alter table public.settings        enable row level security;
alter table public.recommendations enable row level security;
alter table public.rec_events      enable row level security;
alter table public.llm_usage       enable row level security;

-- Catalog: everyone signed in reads; only the service role (pipeline, edge functions) writes.
create policy "catalog read" on public.expressions for select to authenticated using (true);
create policy "examples read" on public.examples  for select to authenticated using (true);

-- Own rows only.
create policy "own words"    on public.user_words     for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own reviews"  on public.reviews        for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own focus"    on public.focus_sessions for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own settings" on public.settings       for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own recs"     on public.recommendations for select to authenticated using (user_id = auth.uid());
create policy "own events"   on public.rec_events     for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
-- llm_usage: service role only (no policy = no access for clients).

-------------------------------------------------------------------------------
-- RPCs
-------------------------------------------------------------------------------

-- Catalog lookup: exact normalized match, else best trigram match above a threshold.
create or replace function public.lookup_expression(q text, min_sim real default 0.55)
returns setof public.expressions
language sql stable security definer set search_path = public, extensions as $$
  with n as (select public.normalize_phrase(q) as k)
  (select e.* from public.expressions e, n where e.norm = n.k limit 1)
  union all
  (select e.* from public.expressions e, n
    where not exists (select 1 from public.expressions x where x.norm = n.k)
      and similarity(e.norm, n.k) >= min_sim
    order by similarity(e.norm, n.k) desc limit 1)
$$;
revoke execute on function public.lookup_expression(text, real) from anon, authenticated;

-- Content-based candidates, "multi-interest" style:
-- for each of the user's latest saved expressions (starred ones weighted up),
-- take its nearest catalog neighbours, then keep each candidate's best score
-- and remember which saved expression it came from (shown as the "because").
create or replace function public.recommend_candidates(p_user uuid, per_seed int default 15, max_seeds int default 30)
returns table (id bigint, phrase text, meaning_ko text, nuance_ko text, freq_per_million real,
               embedding extensions.vector, score real, because text)
language sql stable security definer set search_path = public, extensions as $$
  with seeds as (
    select w.phrase as seed_phrase, e.embedding, case when w.starred then 1.15 else 1.0 end as w
    from public.user_words w join public.expressions e on e.id = w.expression_id
    where w.user_id = p_user and e.embedding is not null
    order by w.starred desc, w.created_at desc
    limit max_seeds
  ),
  owned as (
    select expression_id from public.user_words where user_id = p_user and expression_id is not null
  ),
  recently_shown as (
    select expression_id from public.rec_events
    where user_id = p_user and action in ('shown','dismissed') and at > now() - interval '14 days'
  ),
  cand as (
    select c.id, s.seed_phrase, ((1 - (c.embedding <=> s.embedding)) * s.w)::real as score
    from seeds s
    cross join lateral (
      select e.id, e.embedding from public.expressions e
      where e.embedding is not null and e.meaning_ko is not null
      order by e.embedding <=> s.embedding
      limit per_seed
    ) c
  ),
  best as (
    select distinct on (cand.id) cand.id, cand.score, cand.seed_phrase
    from cand
    where cand.id not in (select expression_id from owned)
      and cand.id not in (select expression_id from recently_shown)
    order by cand.id, cand.score desc
  )
  select e.id, e.phrase, e.meaning_ko, e.nuance_ko, e.freq_per_million, e.embedding, b.score, b.seed_phrase
  from best b join public.expressions e on e.id = b.id
  order by b.score desc
  limit 80
$$;
revoke execute on function public.recommend_candidates(uuid, int, int) from anon, authenticated;

-- Cold start: common, well-described expressions the user doesn't have yet.
create or replace function public.popular_candidates(p_user uuid, k int default 40)
returns table (id bigint, phrase text, meaning_ko text, nuance_ko text, freq_per_million real,
               embedding extensions.vector, score real, because text)
language sql stable security definer set search_path = public, extensions as $$
  select e.id, e.phrase, e.meaning_ko, e.nuance_ko, e.freq_per_million, e.embedding,
         coalesce(e.freq_per_million, 0)::real as score, null::text as because
  from public.expressions e
  where e.meaning_ko is not null and e.embedding is not null
    and not exists (select 1 from public.user_words w where w.user_id = p_user and w.expression_id = e.id)
  order by e.freq_per_million desc nulls last
  limit k
$$;
revoke execute on function public.popular_candidates(uuid, int) from anon, authenticated;

-- Daily activity for the stats panel (reviews, words added, focus sessions), in the user's time zone.
create or replace function public.my_activity(days int default 35)
returns table (day date, reviews int, added int, focus int)
language sql stable security invoker set search_path = public as $$
  with tz as (select coalesce((select timezone from public.settings where user_id = auth.uid()), 'Asia/Seoul') as z),
  d as (select generate_series(((now() at time zone (select z from tz))::date - (days - 1)), (now() at time zone (select z from tz))::date, interval '1 day')::date as day)
  select d.day,
    (select count(*)::int from public.reviews r where r.user_id = auth.uid() and (r.reviewed_at at time zone (select z from tz))::date = d.day),
    (select count(*)::int from public.user_words w where w.user_id = auth.uid() and (w.created_at at time zone (select z from tz))::date = d.day),
    (select count(*)::int from public.focus_sessions f where f.user_id = auth.uid() and (f.ended_at at time zone (select z from tz))::date = d.day)
  from d order by d.day
$$;
