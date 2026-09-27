create table if not exists public.clients (
  id                text primary key,
  name              text        not null,
  tagline           text        not null default '',
  greeting          text        not null default '',
  phone             text        not null default '',
  email             text        not null default '',
  service_area      jsonb       not null default '[]'::jsonb,
  hours             jsonb       not null default '[]'::jsonb,
  services          jsonb       not null default '[]'::jsonb,
  faqs              jsonb       not null default '[]'::jsonb,
  policies          jsonb       not null default '{}'::jsonb,
  tone              text        not null default '',
  active            boolean     not null default true,
  created_at        timestamptz not null default now()
);

create table if not exists public.leads (
  id            text primary key,
  client_id     text        not null references public.clients(id) on delete cascade,
  client_name   text        not null,
  name          text        not null,
  phone         text,
  email         text,
  service_needed text       not null,
  urgency       text        not null default 'soon'
                  check (urgency in ('emergency', 'soon', 'planning')),
  notes         text,
  transcript    jsonb       not null default '[]'::jsonb,
  status        text        not null default 'new'
                  check (status in ('new', 'contacted', 'won', 'lost')),
  created_at    timestamptz not null default now()
);

create index if not exists leads_client_created_idx
  on public.leads (client_id, created_at desc);

alter table public.clients enable row level security;
alter table public.leads  enable row level security;
