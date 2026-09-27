alter table public.clients
  add column if not exists portal_hash text,
  add column if not exists portal_enabled boolean not null default false;

comment on column public.clients.portal_hash is
  'SHA-256 of the client portal password. Never store the password itself.';

comment on column public.clients.portal_enabled is
  'When false the client cannot sign in to their portal at all.';
