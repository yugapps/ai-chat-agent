-- Magic-link sign-in for the client portal.
--
-- The client types their email, gets a one-time link, and clicks it. No
-- password to lose, which is the point: tradespeople forget passwords and
-- every reset becomes a support request.
--
-- Passwords stay supported as a fallback, so nothing that already works breaks.

create table if not exists public.portal_tokens (
  id          text primary key,
  client_id   text        not null references public.clients(id) on delete cascade,
  email       text        not null,
  expires_at  timestamptz not null default (now() + interval '15 minutes'),
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);

create index if not exists portal_tokens_client_idx
  on public.portal_tokens (client_id, created_at desc);

alter table public.portal_tokens enable row level security;
