create table if not exists public.threads (
  id           text primary key,
  client_id    text        not null references public.clients(id) on delete cascade,
  channel      text        not null default 'web',
  visitor_key  text        not null,
  messages     jsonb       not null default '[]'::jsonb,
  lead_id      text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create unique index if not exists threads_visitor_uniq
  on public.threads (client_id, channel, visitor_key);

create index if not exists threads_client_recent_idx
  on public.threads (client_id, updated_at desc);

alter table public.threads enable row level security;

comment on table public.threads is
  'Persisted conversation transcripts, one row per visitor per channel. channel is web today; whatsapp is added on top of this later.';

comment on column public.threads.visitor_key is
  'web: opaque key from the widget. whatsapp: sender phone number in E.164 form.';