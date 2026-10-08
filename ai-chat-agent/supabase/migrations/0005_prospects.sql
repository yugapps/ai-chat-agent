-- Sales prospects.
--
-- These are deliberately NOT stored in the leads table. leads.client_id is
-- `not null references clients(id)`, so every lead must already belong to a
-- paying client. A prospect is the opposite: someone who filled in a form and
-- is not yet a client, so there is no client_id to point at. Forcing them into
-- clients would mean inventing a client record for every enquiry and then
-- having to delete the ones that never converted.
--
-- One table for both the website enquiry form and the AI chat product page, with
-- a source column so the two are separable later.

create table if not exists public.prospects (
  id           text primary key,
  name         text        not null,
  business     text,
  email        text,
  phone        text,
  area         text,
  message      text,
  source       text        not null default 'ai-chat',
  created_at   timestamptz not null default now(),
  -- 'new' until someone picks it up. Kept loose so it can grow without a
  -- migration every time the sales process changes.
  status       text        not null default 'new'
);

-- Prospect list is read newest first, usually filtered by source.
create index if not exists prospects_source_recent_idx
  on public.prospects (source, created_at desc);

alter table public.prospects enable row level security;