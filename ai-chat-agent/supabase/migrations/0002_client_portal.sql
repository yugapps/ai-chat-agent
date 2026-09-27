-- Client portal access
-- Adds per-client portal credentials so a client can sign in and see only
-- their own leads and edit their own knowledge base.
--
-- Safe to run on an existing database: the columns are nullable and default to
-- "no portal", so nobody gains access until you grant it.

alter table public.clients
  add column if not exists portal_hash text,
  add column if not exists portal_enabled boolean not null default false;

comment on column public.clients.portal_hash is
  'SHA-256 of the client portal password. Never store the password itself.';

comment on column public.clients.portal_enabled is
  'When false the client cannot sign in to their portal at all.';

-- Do not backfill an access grant here. Passwords are issued one at a time from
-- the admin console so the plaintext is only ever shown once to the operator.
