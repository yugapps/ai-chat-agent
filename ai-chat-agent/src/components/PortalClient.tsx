'use client';

import { useState } from 'react';
import TimeAgo from '@/components/TimeAgo';
import type { ClientConfig, Lead } from '@/lib/types';

type Knowledge = {
  tagline: string;
  greeting: string;
  phone: string;
  hours: string[];
  serviceArea: string[];
  services: ClientConfig['services'];
  faqs: ClientConfig['faqs'];
};

type Props = {
  clientId: string;
  clientName: string;
  locked: boolean;
  leads?: Lead[];
  knowledge?: Knowledge;
  appUrl?: string;
  justSent?: boolean;
  linkExpired?: boolean;
  emailKnown?: boolean;
};

export default function PortalClient({
  clientId,
  clientName,
  locked,
  leads = [],
  knowledge,
  appUrl,
  justSent = false,
  linkExpired = false,
  emailKnown = false,
}: Props) {
  const [mode, setMode] = useState<'email' | 'password'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(linkExpired ? 'That sign-in link has expired. Ask for a new one.' : '');
  const [notice, setNotice] = useState(justSent ? 'Check your inbox. The link works once and expires in 15 minutes.' : '');
  const [busy, setBusy] = useState(false);

  const requestLink = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/portal/magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Could not send the link. Try again.');
        return;
      }
      // In local development there is no mail provider, so the link comes back
      // directly and we show it rather than pretending an email was sent.
      if (data.devLink) {
        setNotice(`Email is not configured yet. Open your link: ${data.devLink}`);
        return;
      }
      setNotice(
        data.emailConfigured
          ? 'If that address is on file, a sign-in link is on its way. Check spam too.'
          : 'Email delivery is not set up yet. Ask the person who built your site for a password.',
      );
    } catch {
      setError('Could not reach the server. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const signIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/portal/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'That password did not match.');
        return;
      }
      window.location.reload();
    } catch {
      setError('Could not reach the server. Try again.');
    } finally {
      setBusy(false);
    }
  };

  if (locked) {
    return (
      <main className="portal-page">
        <div className="portal-card">
          <div className="brand" style={{ marginBottom: '1.2rem' }}>
            <span className="brand-mark" aria-hidden="true">
              GI
            </span>
            <span>
              Good Influence <span style={{ color: 'var(--coral)' }}>AI</span>
            </span>
          </div>
          <h1>{clientName}</h1>
          <p className="portal-lede">
            {mode === 'email'
              ? 'Enter your email and we will send you a sign-in link. No password to remember.'
              : 'Sign in with your password.'}
          </p>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="callout callout-success" role="status" style={{ marginBottom: '1rem' }}>
              {notice}
            </p>
          )}

          {mode === 'email' ? (
            <form onSubmit={requestLink}>
              <div className="field">
                <label className="sr-only" htmlFor="email">
                  Your email address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@yourbusiness.com"
                  autoComplete="email"
                  required
                  autoFocus
                />
              </div>
              <button
                className="btn btn-primary btn-lg"
                type="submit"
                disabled={busy}
                style={{ width: '100%', marginTop: '0.7rem' }}
              >
                {busy ? 'Sending...' : 'Email me a sign-in link'}
              </button>
              <p className="portal-foot">
                {emailKnown ? (
                  <button className="link-btn" type="button" onClick={() => setMode('password')}>
                    Use a password instead
                  </button>
                ) : (
                  'No email is on file for this account. Ask the person who built your site for a password.'
                )}
              </p>
            </form>
          ) : (
            <form onSubmit={signIn}>
              <div className="field">
                <label className="sr-only" htmlFor="pw">
                  Your password
                </label>
                <input
                  id="pw"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                  autoComplete="current-password"
                  required
                  autoFocus
                />
              </div>
              <button
                className="btn btn-primary btn-lg"
                type="submit"
                disabled={busy}
                style={{ width: '100%', marginTop: '0.7rem' }}
              >
                {busy ? 'Checking...' : 'Sign in'}
              </button>
              <p className="portal-foot">
                <button className="link-btn" type="button" onClick={() => { setMode('email'); setError(''); }}>
                  Email me a link instead
                </button>
              </p>
            </form>
          )}
        </div>
      </main>
    );
  }

  return <PortalDashboard clientId={clientId} clientName={clientName} leads={leads} knowledge={knowledge} appUrl={appUrl} />;
}

function PortalDashboard({
  clientId,
  clientName,
  leads,
  knowledge,
  appUrl,
}: {
  clientId: string;
  clientName: string;
  leads: Lead[];
  knowledge?: Knowledge;
  appUrl?: string;
}) {
  const [tab, setTab] = useState<'leads' | 'knowledge'>('leads');
  const [kb, setKb] = useState<Knowledge>(knowledge ?? {
    tagline: '', greeting: '', phone: '', hours: [], serviceArea: [], services: [], faqs: [],
  });
  const [saveState, setSaveState] = useState<{ kind: 'idle' | 'busy' | 'ok' | 'error'; message?: string }>({
    kind: 'idle',
  });

  const emergency = leads.filter((l) => l.urgency === 'emergency').length;
  const reachable = leads.filter((l) => l.phone || l.email).length;

  /*
   * A plain <a href> download navigates the browser to whatever the endpoint
   * returns, so an expired session dumped the client on a raw
   * {"error":"Unauthorized"} page and the button looked broken. Fetch it,
   * handle the failure in place, and only then save a real file.
   */
  const [downloadState, setDownloadState] = useState<{
    kind: 'idle' | 'busy' | 'error' | 'ok';
    message?: string;
  }>({ kind: 'idle' });

  const downloadCsv = async () => {
    setDownloadState({ kind: 'busy' });
    try {
      const res = await fetch(`/api/portal/leads?clientId=${clientId}&format=csv`, {
        credentials: 'same-origin',
        // Ask for JSON so an expired session returns a 401 instead of an HTML
        // redirect, which would otherwise be saved to the file as a fake CSV.
        headers: { Accept: 'application/json' },
      });

      if (res.status === 401 || res.status === 403) {
        setDownloadState({
          kind: 'error',
          message:
            'Your sign-in has expired. Sign in again on this page, then download. If that keeps happening, ask for a new password.',
        });
        return;
      }
      if (!res.ok) {
        setDownloadState({ kind: 'error', message: 'The download failed. Please try again.' });
        return;
      }

      // Belt and braces: never write a non-CSV body to a .csv file.
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('text/csv')) {
        setDownloadState({
          kind: 'error',
          message: 'The server did not return a spreadsheet. Please sign in again and retry.',
        });
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get('content-disposition') ?? '';
      const match = /filename="?([^"]+)"?/.exec(disposition);
      const filename = match?.[1] ?? `${clientId}-leads.csv`;

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      // Give the browser a moment to start the download before revoking.
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);

      setDownloadState({ kind: 'ok', message: `Downloaded ${filename}` });
      window.setTimeout(() => setDownloadState({ kind: 'idle' }), 4000);
    } catch {
      setDownloadState({ kind: 'error', message: 'Could not reach the server. Please try again.' });
    }
  };

  const saveKnowledge = async () => {
    setSaveState({ kind: 'busy' });
    try {
      const res = await fetch('/api/portal/knowledge', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, patch: kb }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveState({ kind: 'error', message: data.error ?? 'Could not save.' });
        return;
      }
      setSaveState({ kind: 'ok', message: 'Saved. Your assistant will use this straight away.' });
    } catch {
      setSaveState({ kind: 'error', message: 'Could not reach the server.' });
    }
  };

  return (
    <div className="portal-shell">
      <header className="portal-topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            GI
          </span>
          <span>
            Good Influence <span style={{ color: 'var(--coral)' }}>AI</span>
          </span>
        </div>
        <div className="portal-topbar-right">
          <span className="portal-who">{clientName}</span>
          <button
            className="btn"
            type="button"
            onClick={async () => {
              await fetch('/api/portal/logout', { method: 'POST' });
              window.location.reload();
            }}
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="portal-main">
        <nav className="portal-tabs" aria-label="Portal sections">
          <button
            type="button"
            className={`portal-tab${tab === 'leads' ? ' is-active' : ''}`}
            onClick={() => setTab('leads')}
          >
            Leads ({leads.length})
          </button>
          <button
            type="button"
            className={`portal-tab${tab === 'knowledge' ? ' is-active' : ''}`}
            onClick={() => setTab('knowledge')}
          >
            My assistant
          </button>
        </nav>

        {tab === 'leads' ? (
          <>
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
            </dl>

            <section className="panel">
              <div className="panel-head">
                <h2>Your leads</h2>
                <button
                  className="btn"
                  type="button"
                  onClick={downloadCsv}
                  disabled={downloadState.kind === 'busy'}
                >
                  {downloadState.kind === 'busy' ? 'Preparing...' : 'Download CSV'}
                </button>
              </div>
              {downloadState.kind === 'error' && (
                <p className="callout callout-warn portal-inline-alert" role="alert">
                  {downloadState.message}
                </p>
              )}
              {downloadState.kind === 'ok' && (
                <p className="callout callout-success portal-inline-alert" role="status">
                  {downloadState.message}
                </p>
              )}
              {leads.length === 0 ? (
                <div className="empty">
                  <strong>No leads yet</strong>
                  Your assistant is live and answering questions. The first enquiry will appear
                  here as soon as someone gives you their details.
                </div>
              ) : (
                <div>
                  <div className="lead-row is-head">
                    <span>Name</span>
                    <span>What they need</span>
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
                        <summary>View conversation</summary>
                        <div style={{ paddingTop: '0.5rem' }}>
                          {lead.transcript.map((m, i) => (
                            <div key={i} className={`bubble ${m.role === 'user' ? 'bubble-user' : 'bubble-agent'}`}>
                              <b>{m.role === 'user' ? 'Visitor' : 'Assistant'}</b>
                              {m.content}
                            </div>
                          ))}
                        </div>
                      </details>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : (
          <section className="panel">
            <div className="panel-head">
              <h2>What your assistant knows</h2>
              <span className="mode-note">Edit freely</span>
            </div>
            <div className="panel-body">
              <p className="portal-hint">
                This is the only source of truth for your assistant. If something is not on this
                page, it will tell people it does not know rather than guessing. That is what keeps
                you out of trouble, so leave a pricing note blank rather than inventing one.
              </p>

              <div className="form-grid">
                <div className="field field-full">
                  <label htmlFor="k-tagline">One-line summary</label>
                  <input
                    id="k-tagline"
                    value={kb.tagline}
                    onChange={(e) => setKb({ ...kb, tagline: e.target.value })}
                  />
                </div>
                <div className="field field-full">
                  <label htmlFor="k-greeting">Opening message</label>
                  <textarea
                    id="k-greeting"
                    rows={2}
                    value={kb.greeting}
                    onChange={(e) => setKb({ ...kb, greeting: e.target.value })}
                  />
                </div>
                <div className="field field-full">
                  <label htmlFor="k-phone">Phone</label>
                  <input
                    id="k-phone"
                    value={kb.phone}
                    onChange={(e) => setKb({ ...kb, phone: e.target.value })}
                  />
                </div>
              </div>

              <RepeatEditor
                label="Opening hours"
                hint="One line per line. State emergency rules here."
                rows={kb.hours}
                onChange={(hours) => setKb({ ...kb, hours })}
              />
              <RepeatEditor
                label="Areas you cover"
                hint="One per line. Your assistant will say it does not cover anywhere else."
                rows={kb.serviceArea}
                onChange={(serviceArea) => setKb({ ...kb, serviceArea })}
              />

              <div className="repeat">
                <div className="repeat-head">
                  <div>
                    <h3>Services</h3>
                    <p className="field-hint">The more specific these are, the better the answers.</p>
                  </div>
                  <button
                    className="btn"
                    type="button"
                    onClick={() => setKb({ ...kb, services: [...kb.services, { name: '', description: '', priceNote: '' }] })}
                  >
                    Add
                  </button>
                </div>
                <div className="repeat-rows">
                  {kb.services.map((s, i) => (
                    <div className="repeat-row" key={i}>
                      <div className="field">
                        <label htmlFor={`s-n-${i}`}>Name</label>
                        <input
                          id={`s-n-${i}`}
                          value={s.name}
                          onChange={(e) =>
                            setKb({
                              ...kb,
                              services: kb.services.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)),
                            })
                          }
                        />
                      </div>
                      <div className="field">
                        <label htmlFor={`s-p-${i}`}>Pricing note</label>
                        <input
                          id={`s-p-${i}`}
                          value={s.priceNote ?? ''}
                          onChange={(e) =>
                            setKb({
                              ...kb,
                              services: kb.services.map((x, j) => (j === i ? { ...x, priceNote: e.target.value } : x)),
                            })
                          }
                          placeholder="Leave blank if you quote per job"
                        />
                      </div>
                      <div className="field field-full">
                        <label htmlFor={`s-d-${i}`}>What it involves</label>
                        <input
                          id={`s-d-${i}`}
                          value={s.description}
                          onChange={(e) =>
                            setKb({
                              ...kb,
                              services: kb.services.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)),
                            })
                          }
                        />
                      </div>
                      {kb.services.length > 1 && (
                        <button
                          className="repeat-remove"
                          type="button"
                          aria-label={`Remove service ${i + 1}`}
                          onClick={() => setKb({ ...kb, services: kb.services.filter((_, j) => j !== i) })}
                        >
                          &times;
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="repeat">
                <div className="repeat-head">
                  <div>
                    <h3>Common questions</h3>
                    <p className="field-hint">These save you the most phone calls.</p>
                  </div>
                  <button
                    className="btn"
                    type="button"
                    onClick={() => setKb({ ...kb, faqs: [...kb.faqs, { q: '', a: '' }] })}
                  >
                    Add
                  </button>
                </div>
                <div className="repeat-rows">
                  {kb.faqs.map((f, i) => (
                    <div className="repeat-row" key={i}>
                      <div className="field field-full">
                        <label htmlFor={`f-q-${i}`}>Question</label>
                        <input
                          id={`f-q-${i}`}
                          value={f.q}
                          onChange={(e) =>
                            setKb({ ...kb, faqs: kb.faqs.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)) })
                          }
                        />
                      </div>
                      <div className="field field-full">
                        <label htmlFor={`f-a-${i}`}>Answer</label>
                        <textarea
                          id={`f-a-${i}`}
                          rows={2}
                          value={f.a}
                          onChange={(e) =>
                            setKb({ ...kb, faqs: kb.faqs.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)) })
                          }
                        />
                      </div>
                      {kb.faqs.length > 1 && (
                        <button
                          className="repeat-remove"
                          type="button"
                          aria-label={`Remove question ${i + 1}`}
                          onClick={() => setKb({ ...kb, faqs: kb.faqs.filter((_, j) => j !== i) })}
                        >
                          &times;
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {saveState.message && (
                <p className={saveState.kind === 'ok' ? 'callout callout-success' : 'callout callout-warn'} role="status">
                  {saveState.message}
                </p>
              )}

              <button className="btn btn-primary btn-lg" type="button" onClick={saveKnowledge} disabled={saveState.kind === 'busy'}>
                {saveState.kind === 'busy' ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </section>
        )}

        {appUrl && (
          <section className="panel">
            <div className="panel-head">
              <h2>Your chat button on your website</h2>
            </div>
            <div className="panel-body">
              <p className="portal-hint">
                This one line puts the chat button on your site. If someone else looks after your
                website, send it to them.
              </p>
              <div className="snippet-row">
                <code className="snippet">{`<script src="${appUrl}/widget.js?client=${clientId}" async></script>`}</code>
                <button
                  className="btn"
                  type="button"
                  onClick={() =>
                    navigator.clipboard
                      ?.writeText(`<script src="${appUrl}/widget.js?client=${clientId}" async></script>`)
                      .then(() => setSaveState({ kind: 'ok', message: 'Copied.' }))
                  }
                >
                  Copy
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function RepeatEditor({
  label,
  hint,
  rows,
  onChange,
}: {
  label: string;
  hint: string;
  rows: string[];
  onChange: (rows: string[]) => void;
}) {
  // Ids must be safe to use in a label[for] and in test selectors, so slug the
  // label instead of interpolating the raw text.
  const idBase = `r-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  return (
    <div className="repeat">
      <div className="repeat-head">
        <div>
          <h3>{label}</h3>
          <p className="field-hint">{hint}</p>
        </div>
        <button className="btn" type="button" onClick={() => onChange([...rows, ''])}>
          Add
        </button>
      </div>
      <div className="repeat-rows">
        {rows.map((row, i) => (
          <div className="repeat-row" key={i}>
            <div className="field field-full">
              <label htmlFor={`${idBase}-${i}`}>
                {label} {i + 1}
              </label>
              <input
                id={`${idBase}-${i}`}
                value={row}
                onChange={(e) => onChange(rows.map((x, j) => (j === i ? e.target.value : x)))}
              />
            </div>
            {rows.length > 1 && (
              <button
                className="repeat-remove"
                type="button"
                aria-label={`Remove ${label} ${i + 1}`}
                onClick={() => onChange(rows.filter((_, j) => j !== i))}
              >
                &times;
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
