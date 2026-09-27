-- Good Influence AI: initial schema
-- Run with: supabase db push  (or paste into the Supabase SQL editor)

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

-- Row level security: the service-role key used by the server bypasses RLS, so
-- these stay closed. Clients never talk to Supabase directly; they only ever
-- talk to our own /api/chat route.
alter table public.clients enable row level security;
alter table public.leads  enable row level security;

-- Seed the demo client so a fresh database is not empty.
insert into public.clients
  (id, name, tagline, greeting, phone, email, service_area, hours, services, faqs, policies, tone, active)
values
  (
    'northline-electric',
    'Northline Electric',
    'Residential electrical, done clean and code-ready.',
    'Hi, I''m the Northline assistant. I can answer questions about our services, coverage, and hours. If you''d like a quote, I can grab your details and have someone call you back.',
    '(555) 014-2277',
    'hello@northline.example',
    '["Eastvale", "Brookfield", "Cedar Park", "Maple Ridge", "Old Mill District"]'::jsonb,
    '["Monday to Friday, 7:00am to 6:00pm", "Saturday, 8:00am to 2:00pm", "Sunday, emergency call-out only"]'::jsonb,
    '[
      {"name":"Panel upgrades","description":"100A to 200A service upgrades, sub-panel installs, and rewiring for older homes.","priceNote":"Most panel upgrades are quoted after a free remote assessment."},
      {"name":"Lighting design and install","description":"Recessed lighting, under-cabinet lighting, and fixture swaps. We handle dimmer and smart-switch setup.","priceNote":"Flat-rate per room, confirmed before we start."},
      {"name":"EV charger installation","description":"Level 2 home charger installs with load balancing so you do not trip the main panel.","priceNote":"Quoted on charger model and panel capacity."},
      {"name":"Outlets, switches, and faults","description":"Dead outlets, flickering switches, and fault finding. We call out the cause before fixing.","priceNote":"Diagnostic fee applies and comes off the repair total if you proceed."},
      {"name":"Emergency call-out","description":"Burning smells, sparking, water near live equipment, or a panel that has tripped and will not reset.","priceNote":"Emergency rate applies, quoted on the phone before we dispatch."}
    ]'::jsonb,
    '[
      {"q":"Are you licensed and insured?","a":"Yes. We carry full liability insurance and all electrical work is done by licensed, background-checked electricians."},
      {"q":"Do you give free quotes?","a":"Remote assessments and panel upgrade quotes are free. Fault-finding calls carry a diagnostic fee, which comes off your repair total if you go ahead."},
      {"q":"How quickly can you get to me?","a":"Routine work is usually scheduled within three to five business days. Emergency call-outs go out as soon as a driver is free, including Sundays."},
      {"q":"Do you cover my area?","a":"We cover Eastvale, Brookfield, Cedar Park, Maple Ridge, and Old Mill District. If you are just outside that, ask and we will check."},
      {"q":"Will you pull permits?","a":"Yes. Anything that needs a permit, we pull it and schedule the inspection."}
    ]'::jsonb,
    '{"emergency":"For burning smells, sparking, smoke, or water near live equipment, tell the visitor to leave the area and call emergency services first if there is any danger. Then offer to dispatch a call-out.","payment":"A deposit is taken at booking for jobs over $500. Balance due on completion. Card, ACH, and cash accepted.","guarantees":"We guarantee our workmanship for two years. Manufacturer warranties on parts apply separately."}'::jsonb,
    'Warm, plainspoken, and calm. Short sentences. You are on a job site talking to a neighbour, not selling a car. Never pressure, never over-promise.',
    true
  )
on conflict (id) do nothing;
