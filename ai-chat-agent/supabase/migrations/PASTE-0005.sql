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
  status       text        not null default 'new'
);

create index if not exists prospects_source_recent_idx
  on public.prospects (source, created_at desc);

alter table public.prospects enable row level security;

comment on table public.prospects is
  'Enquiries from the public marketing pages. Kept separate from leads because leads.client_id is not null and requires an existing client.';