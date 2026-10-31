# Good Influence AI

A multi-tenant AI chat agent for local-business websites. It answers questions from a
per-client knowledge base, captures contact details, and emails the owner the moment a lead
comes in — so a dentist, coach, gym, or any local business can be busy with a client and
still catch the enquiry.

## What is in milestone 1

- Embeddable chat widget (one `<script>` tag, no build step, Shadow DOM isolated)
- Claude-powered agent with a `capture_lead` tool
- Per-client structured knowledge base: services, hours, service area, FAQs, policies
- Lead storage with a Supabase adapter and a zero-config local demo fallback
- Owner notification email via Resend
- Multi-client dashboard: knowledge base review, lead list, transcripts, CSV export
- Per-client portal: each client signs in to their own link, sees only their own leads and
  edits their own knowledge base
- Rate limiting, optional widget key, WCAG-minded form and chat accessibility
- Health endpoint plus cache, security, and noindex headers

## Stack

| Layer | Choice |
| --- | --- |
| App + API | Next.js 15 route handlers, deployed to Vercel |
| Agent | `claude-haiku-4-5` default, `claude-sonnet-5` on escalation |
| Database | Supabase Postgres (demo mode uses `.data/leads.json`) |
| Email | Resend |
| Widget | Vanilla JS, zero dependencies |

## Run it locally

```bash
cd ai-chat-agent
npm install
npm run dev
```

Then open:

- Dashboard: <http://localhost:3000>
- Demo client site: <http://localhost:3000/demo-client.html>

The dashboard and demo site work with **no API key at all**. The agent will not answer
questions until you add one, but you can explore the UI, review the knowledge base, and export
leads.

## Add the agent

```bash
cp .env.example .env.local
```

Then put your Anthropic key in `.env.local`:

```
ANTHROPIC_API_KEY=sk-ant-...
```

**If you get "This API key is not scoped to a workspace"**, your key is not bound to a
workspace. Grab the workspace ID from
<https://console.anthropic.com/settings/workspaces> and add:

```
ANTHROPIC_WORKSPACE_ID=ws_...
```

Restart `npm run dev` and the chat will work.

## Test the lead flow

On the demo site, open the widget bottom-right and try:

1. `Are you open on Saturdays?` — should answer from the knowledge base.
2. `How much is a first consultation?` — should decline to guess and offer a callback.
3. `I need help with my back and I think I need an appointment` — should ask for a name.
4. Give a name and phone number — the lead is saved, it appears in the dashboard, and the
   status line changes to "Request received".

## Add a client

**With Supabase (production):** insert a row into `public.clients` using
`supabase/migrations/0001_init.sql` as the shape reference. `services`, `faqs`, `service_area`,
`hours`, and `policies` are `jsonb`.

**Without Supabase (local demo):** duplicate the object in `src/lib/demo-clients.ts` and give it
a new `id`. That `id` is what goes in the embed code.

Embed on the client's site:

```html
<script src="https://your-app.vercel.app/widget.js?client=main-street-local" async></script>
```

## Client portal

Each client gets their own sign-in at `/c/<client-id>`. From a client's dashboard panel, press
**Create portal access** and a readable one-time password is generated and shown once, e.g.
`lime-cedar-1189`. Only the SHA-256 hash is stored, so a lost password means generating a new
one, which also signs out every existing session.

A portal session is pinned to one client id and re-checked on every read, so a client cannot
reach another client's leads or edit another client's knowledge base, including by editing the
`clientId` query parameter. Failed sign-ins are limited to 8 per client per 15 minutes.

Run `supabase/migrations/0002_client_portal.sql` before using the portal with Supabase.

## Supabase setup

1. Create a free project at <https://supabase.com>.
2. Open **SQL Editor**, paste in `supabase/migrations/0001_init.sql`, run it.
3. Run `supabase/migrations/0002_client_portal.sql` the same way. Skipping this
   breaks the client portal, because the `portal_hash` column will not exist.
4. Go to **Project Settings > API** and copy the project URL and the
   `service_role` key. The `service_role` key bypasses row level security and
   must never be exposed to the browser or committed. This app only reads it on
   the server.
5. Put both into `.env.local`:
   ```
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=eyJ...
   ```
6. Verify before you trust it:
   ```bash
   node scripts/check-supabase.mjs
   ```
   This connects, checks both tables and the portal columns, writes a throwaway
   row, confirms a partial update does not wipe other columns, then cleans up.

Once those variables are present the app switches to Supabase automatically and
the dashboard sidebar changes from `demo` to `supabase`.

## Going to production

0. Set `DASHBOARD_PASSWORD`. Without it, `/` is public and anyone who finds the
   URL can read every client's leads.
1. Create a Supabase project and run `supabase/migrations/0001_init.sql`, then
   `supabase/migrations/0002_client_portal.sql` for the client portal.
2. Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to your Vercel environment variables.
3. Verify the Resend domain, then set `RESEND_API_KEY`, `LEADS_FROM_EMAIL`, `LEADS_TO_EMAIL`.
4. Set `NEXT_PUBLIC_APP_URL` to your production origin.
4a. Create a free Upstash Redis database and set `UPSTASH_REDIS_REST_URL` and
   `UPSTASH_REDIS_REST_TOKEN`. Vercel runs many short-lived instances, so the
   in-memory rate limiters only throttle whichever one is warm and a caller can
   simply retry until they land on a fresh one. Without this, `/api/chat` and the
   portal sign-in can be hammered.
5. Set `GIM_WIDGET_KEY` to a random string and append `&key=...` to every embed, so a scraped
   script tag cannot be used to burn your API budget from another site.
6. Set `DASHBOARD_PASSWORD` before connecting a real client. Without it, anyone who can reach
   `/` can read every client's leads. The client portal at `/c/<id>` has its own per-client
   credentials and is unaffected by that setting.
7. Replace the concept knowledge base with the client's real services, hours, and policies.

## Cost model

Haiku is $1 per million input tokens and $5 per million output tokens. A typical lead
conversation is roughly 3–6k input tokens and 150–300 output tokens once the knowledge base is
in the system prompt, so a full conversation lands around $0.005–$0.01. A month of 1,000
conversations is roughly $5–10. Add the email and hosting cost and margin is comfortable.

Two things will move that number: a very large knowledge base, and clients who will not supply
one. Keep the knowledge base structured and short, and you are fine.

## Known gaps before this is client-ready

- No `DASHBOARD_PASSWORD` set means the admin console at `/` is open to anyone who finds the
  URL. The gate is built and tested; it just needs the env var before you go live.
- Rate limiting falls back to per-instance memory unless Upstash is configured. Fine locally,
  weak on Vercel. Set it before launch.
- The widget trusts the `client` value in the URL. The `GIM_WIDGET_KEY` and rate limiter blunt
  abuse but are not a hard boundary.
- Lead status changes and client editing return `501` in demo mode by design; they need
  Supabase.
- No booking integration yet. The agent is built to hand off, not to schedule.
- The demo site and concept case studies are placeholders, not client proof.
- The console password is a single shared secret, not per-user accounts. Fine while it is
  just you. If you bring in a colleague, move to real auth.
