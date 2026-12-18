-- Explicit API grants, so the app works even when the project was created with
-- "Grant API access to new tables automatically" turned off.
-- What each signed-in user may actually see or change is still limited by the RLS policies.

grant usage on schema public to anon, authenticated, service_role;

-- shared catalog: read-only for signed-in users
grant select on public.expressions, public.examples to authenticated;

-- per-user data: RLS restricts every row to its owner
grant select, insert, update, delete on
  public.user_words, public.reviews, public.focus_sessions, public.settings,
  public.rec_events, public.saved_sentences
to authenticated;
grant select on public.recommendations to authenticated;

-- identity columns (reviews, focus_sessions, rec_events, ...)
grant usage, select on all sequences in schema public to authenticated;

-- RPC the app calls directly
grant execute on function public.my_activity(int) to authenticated;
grant execute on function public.normalize_phrase(text) to authenticated;

-- server side (edge functions, pipeline)
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
