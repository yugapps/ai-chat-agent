-- Good Influence AI: per-client widget theme colours
-- Run with: supabase db push  (or paste into the Supabase SQL editor)

alter table public.clients
  add column if not exists theme jsonb not null default '{}'::jsonb;

-- Backfill existing clients with an empty theme object (defaults apply in code)
update public.clients
  set theme = '{}'::jsonb
  where theme is null;
