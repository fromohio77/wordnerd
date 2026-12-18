-- Display preferences shown on the settings screen.
alter table public.settings
  add column if not exists accent    text not null default '#7b6cf0' check (accent ~ '^#[0-9a-fA-F]{6}$'),
  add column if not exists highlight text not null default '#e4ff6e' check (highlight ~ '^#[0-9a-fA-F]{6}$');
