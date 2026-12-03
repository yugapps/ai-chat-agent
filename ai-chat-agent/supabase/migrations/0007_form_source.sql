-- Good Influence AI: add source column to leads
-- Distinguishes AI-chat leads from public form-endpoint submissions.

alter table public.leads
  add column if not exists source text;

create index if not exists leads_source_idx
  on public.leads (source);

comment on column public.leads.source is
  'chat = AI widget conversation, form = public form endpoint submission';
