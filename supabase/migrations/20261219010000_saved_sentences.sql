-- 예문 Library: real sentences a user keeps (from corpus examples or typed in by hand).
create table public.saved_sentences (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  sentence   text not null check (length(sentence) <= 1000),
  phrase     text not null default '',
  source     text not null default '',     -- e.g. "Tatoeba", "넷플 Suits"
  url        text,                          -- https link to the source, when there is one
  license    text,                          -- e.g. CC BY 2.0 FR for Tatoeba sentences
  created_at timestamptz not null default now(),
  unique (user_id, sentence)
);
create index saved_sentences_user on public.saved_sentences (user_id, created_at desc);
alter table public.saved_sentences enable row level security;
create policy "own sentences" on public.saved_sentences for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
