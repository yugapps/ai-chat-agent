import { Fragment } from 'react';
import Link from 'next/link';
import { headers } from 'next/headers';
import InstallPanel from '@/components/InstallPanel';
import FormEndpointPanel from '@/components/FormEndpointPanel';
import PortalAccess from '@/components/PortalAccess';
import DangerZone from '@/components/DangerZone';
import KnowledgeEditorPanel from '@/components/KnowledgeEditorPanel';
import ThemeEditorPanel from '@/components/ThemeEditorPanel';
import TimeAgo from '@/components/TimeAgo';
import DeleteLeadButton from '@/components/DeleteLeadButton';
import { getStore } from '@/lib/store';
import type { ClientConfig, Lead } from '@/lib/types';

export const dynamic = 'force-dynamic';

/**
 * Works out the public origin of this request.
 *
 * Deriving it from the request beats reading NEXT_PUBLIC_APP_URL, because
 * NEXT_PUBLIC_ values are inlined at build time: a wrong or missing value
 * silently hands clients a localhost install line, and every domain change
 * needs a rebuild. The request is always correct.
 */
async function resolveAppUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, '');

  try {
    const h = await headers();
    const host = h.get('x-forwarded-host') ?? h.get('host');
    if (host) {
      const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
      return `${proto}://${host}`;
    }
  } catch {
    /* headers unavailable, fall through */
  }
  return 'http://localhost:3000';
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string; created?: string }>;
}) {
  const { client: selected, created } = await searchParams;
  const store = getStore();
  const clients = await store.getClients();
  const activeClient = clients.find((c) => c.id === selected) ?? clients[0] ?? null;
  const leads = activeClient ? await store.getLeads(activeClient.id) : [];
  const appUrl = await resolveAppUrl();

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            GI
          </span>
          <span>
            Good Influence <span style={{ color: 'var(--coral)' }}>AI</span>
          </span>
        </Link>

        <div>
          <p className="sidebar-label" style={{ marginBottom: '0.6rem' }}>
            Clients
          </p>
          <nav className="client-list">
            {clients.map((client) => (
              <Link
                key={client.id}
                className={`client-item${client.id === activeClient?.id ? ' is-active' : ''}`}
                href={`/?client=${client.id}`}
              >
                <strong>{client.name}</strong>
                <span>
                  {client.active ? 'Agent live' : 'Agent offline'} · {client.serviceArea.length} areas
                </span>
              </Link>
            ))}
            <Link className="client-item client-item-new" href="/clients/new">
              <strong>+ New client</strong>
              <span>Set up an agent</span>
            </Link>
          </nav>
        </div>

        <div className="sidebar-footer">
          <p>
            Storage mode: <strong>{store.mode}</strong>
          </p>
          {store.mode === 'demo' && (
            <p style={{ color: 'var(--coral)', fontWeight: 700 }}>
              File storage. Leads are lost on redeploy. Add Supabase before taking payments.
            </p>
          )}
          <p>Install code for each client is under their Install panel.</p>
        </div>
      </aside>

      <main className="main">
        {activeClient ? (
          // Keyed so every panel remounts with fresh state when you switch clients;
          // without it the theme editor kept the last client's colours and Save
          // copied them onto the next one.
          <Fragment key={activeClient.id}>
            <header className="topbar">
              <div>
                <h1>{activeClient.name}</h1>
                <p style={{ color: 'var(--ink-faint)', fontSize: '0.8rem', marginTop: '0.2rem' }}>
                  {activeClient.tagline}
                </p>
              </div>
              <div className="topbar-actions">
                <span className={`pill ${activeClient.active ? 'pill-live' : 'pill-off'}`}>
                  {activeClient.active ? 'Live' : 'Paused'}
                </span>
                <a className="btn" href={`/api/leads?clientId=${activeClient.id}&format=csv`}>
                  Export CSV
                </a>
                <a className="btn btn-primary" href={`/demo-client.html?client=${activeClient.id}`} target="_blank" rel="noreferrer">
                  Open demo site
                </a>
              </div>
            </header>

            {created === '1' && (
              <div className="callout callout-success" role="status">
                <strong>Agent created and switched on.</strong> Its knowledge base is live. The
                install line below is what you paste into the client&rsquo;s site. Try the agent on
                the demo page first so you can see how it behaves before the client does.
              </div>
            )}

            <LeadStats leads={leads} />
            <PortalAccess
              clientId={activeClient.id}
              clientName={activeClient.name}
              enabled={Boolean(activeClient.portalEnabled)}
              appUrl={appUrl}
            />
            <InstallPanel
              appUrl={appUrl}
              clientId={activeClient.id}
              clientName={activeClient.name}
              widgetKey={process.env.GIM_WIDGET_KEY}
            />
            <FormEndpointPanel
              appUrl={appUrl}
              clientId={activeClient.id}
              clientName={activeClient.name}
              clientEmail={activeClient.email}
            />
            <DangerZone
              clientId={activeClient.id}
              clientName={activeClient.name}
              leadCount={leads.length}
              isActive={activeClient.active}
              isLastClient={clients.length <= 1}
            />
            <KnowledgeEditorPanel
              client={{
                id: activeClient.id,
                name: activeClient.name,
                tagline: activeClient.tagline,
                greeting: activeClient.greeting,
                phone: activeClient.phone,
                hours: activeClient.hours,
                serviceArea: activeClient.serviceArea,
                services: activeClient.services,
                faqs: activeClient.faqs,
                policies: activeClient.policies,
                tone: activeClient.tone,
              }}
            />
            <ThemeEditorPanel
              client={{
                id: activeClient.id,
                name: activeClient.name,
                theme: activeClient.theme,
              }}
            />
            <LeadList leads={leads} />
          </Fragment>
        ) : (
          <div className="empty">
            <strong>No clients yet</strong>
            Add a client row in Supabase, or keep the demo client in src/lib/demo-clients.ts.
          </div>
        )}
      </main>
    </div>
  );
}

function LeadStats({ leads }: { leads: Lead[] }) {
  const emergency = leads.filter((l) => l.urgency === 'emergency').length;
  const reachable = leads.filter((l) => l.phone || l.email).length;
  const open = leads.filter((l) => l.status === 'new').length;

  return (
    <dl className="stat-row">
      <div className="stat">
        <dt>Total leads</dt>
        <dd>{leads.length}</dd>
      </div>
      <div className="stat is-urgent">
        <dt>Emergency</dt>
        <dd>{emergency}</dd>
      </div>
      <div className="stat">
        <dt>Reachable</dt>
        <dd>{reachable}</dd>
      </div>
      <div className="stat">
        <dt>Not contacted</dt>
        <dd>{open}</dd>
      </div>
    </dl>
  );
}

function LeadList({ leads }: { leads: Lead[] }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Captured leads</h2>
        <span className="mode-note">{leads.length} total</span>
      </div>

      {leads.length === 0 ? (
        <div className="empty">
          <strong>No leads yet</strong>
          Open the demo site and ask the agent something like &ldquo;Are you open on Saturdays, can
          someone come out?&rdquo; Then give it a name and phone number.
        </div>
      ) : (
        <div>
          <div className="lead-row is-head">
            <span>Name</span>
            <span>Need</span>
            <span>Contact</span>
            <span>Urgency</span>
            <span>When</span>
          </div>
          {leads.map((lead) => (
            <div key={lead.id}>
              <div className="lead-row">
                <span className="lead-name">{lead.name}</span>
                <span>{lead.serviceNeeded}</span>
                <span>
                  {lead.phone ? (
                    <a className="tel" href={`tel:${lead.phone.replace(/[^\d+]/g, '')}`}>
                      {lead.phone}
                    </a>
                  ) : lead.email ? (
                    <a className="tel" href={`mailto:${lead.email}`}>
                      {lead.email}
                    </a>
                  ) : (
                    <span className="lead-muted">none given</span>
                  )}
                </span>
                <span className={`urgency urgency-${lead.urgency}`}>{lead.urgency}</span>
                <span className="lead-muted">
                  <TimeAgo iso={lead.createdAt} />
                </span>
              </div>
              <details className="transcript">
                <summary>{lead.source === 'form' ? 'View details' : 'View conversation'}</summary>
                <div style={{ paddingTop: '0.5rem' }}>
                  {lead.notes && (
                    <div className="bubble bubble-agent" style={{ whiteSpace: 'pre-wrap' }}>{lead.notes}</div>
                  )}
                  {lead.transcript.map((m, i) => (
                    <div key={i} className={`bubble ${m.role === 'user' ? 'bubble-user' : 'bubble-agent'}`}>
                      <b>{m.role === 'user' ? 'Visitor' : 'Agent'}</b>
                      {m.content}
                    </div>
                  ))}
                  <DeleteLeadButton id={lead.id} name={lead.name} />
                </div>
              </details>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function formatWhen(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const mins = Math.floor((Date.now() - then) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
