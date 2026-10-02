'use client';

import { useState } from 'react';
import KnowledgeEditor, { type KnowledgeValue } from '@/components/KnowledgeEditor';

/**
 * The shape this panel needs. Deliberately not `ClientConfig`: page.tsx is a
 * server component, so anything passed here is serialised into the RSC payload
 * the browser downloads. `ClientConfig` carries `portalHash`, and shipping the
 * portal password hash to anyone who opens the console is not a trade worth
 * making for convenience.
 */
export type KnowledgeClient = {
  id: string;
  name: string;
} & KnowledgeValue;

type Props = {
  client: KnowledgeClient;
};

const fromClient = (c: KnowledgeClient): KnowledgeValue => ({
  tagline: c.tagline,
  greeting: c.greeting,
  phone: c.phone,
  hours: c.hours,
  serviceArea: c.serviceArea,
  services: c.services,
  faqs: c.faqs,
  policies: c.policies ?? {},
  tone: c.tone,
});

/**
 * Knowledge-base editing from the agency console.
 *
 * The client portal already lets a client edit their own copy, but that does not
 * help when they phone to say the address changed, and it is not something you
 * want to be logging into their portal to do. This is the same editor pointed at
 * a different endpoint.
 *
 * Collapsed by default. The read-only summary is what you normally want; opening
 * a large form on every page load makes the console feel heavier than it is, and
 * it puts an unsaved-edit hazard next to the delete button.
 */
export default function KnowledgeEditorPanel({ client }: Props) {
  const [open, setOpen] = useState(false);
  const [kb, setKb] = useState<KnowledgeValue>(() => fromClient(client));
  const [state, setState] = useState<{
    kind: 'idle' | 'busy' | 'ok' | 'error';
    message?: string;
  }>({ kind: 'idle' });

  const dirty = JSON.stringify(kb) !== JSON.stringify(fromClient(client));

  const save = async () => {
    setState({ kind: 'busy' });
    try {
      const res = await fetch('/api/clients/knowledge', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: client.id, patch: kb }),
      });
      const data = await res.json();
      if (!res.ok) {
        setState({ kind: 'error', message: data.error ?? 'Could not save.' });
        return;
      }
      setState({
        kind: 'ok',
        message: 'Saved. Their assistant uses this straight away, no restart needed.',
      });
      // The summary below the editor renders from props, so refresh once the
      // save is confirmed. Without this the old values stay on screen and it
      // looks like the save failed.
      window.setTimeout(() => window.location.reload(), 900);
    } catch {
      setState({ kind: 'error', message: 'Could not reach the server.' });
    }
  };

  if (!open) {
    return (
      <section className="panel">
        <div className="panel-head">
          <h2>Agent knowledge base</h2>
          <button className="btn" type="button" onClick={() => setOpen(true)}>
            Edit
          </button>
        </div>
        <div className="panel-body">
          <KnowledgeSummary client={client} />
        </div>
      </section>
    );
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Edit knowledge base</h2>
        <span className="mode-note">{client.name}</span>
      </div>
      <div className="panel-body">
        <p className="portal-hint">
          This is the only source of truth for {client.name}&rsquo;s assistant. If something is not
          here, it will tell people it does not know rather than guessing. That is what keeps them
          out of trouble, so leave a pricing note blank rather than inventing one.
        </p>

        <KnowledgeEditor value={kb} onChange={setKb} idPrefix="console" showAdvancedFirst />

        {state.message && (
          <p
            className={state.kind === 'ok' ? 'callout callout-success' : 'callout callout-warn'}
            role="status"
          >
            {state.message}
          </p>
        )}

        <div className="btn-row">
          <button
            className="btn btn-primary btn-lg"
            type="button"
            onClick={save}
            disabled={state.kind === 'busy' || !dirty}
          >
            {state.kind === 'busy' ? 'Saving...' : 'Save changes'}
          </button>
          <button
            className="btn"
            type="button"
            disabled={state.kind === 'busy'}
            onClick={() => {
              setKb(fromClient(client));
              setState({ kind: 'idle' });
              setOpen(false);
            }}
          >
            {dirty ? 'Discard changes' : 'Close'}
          </button>
        </div>
      </div>
    </section>
  );
}

function KnowledgeSummary({ client }: { client: KnowledgeClient }) {
  return (
    <>
      <div className="kb-grid">
        <div className="kb-block">
          <h3>Services ({client.services.length})</h3>
          <ul>
            {client.services.map((s) => (
              <li key={s.name}>
                <strong>{s.name}</strong>
                <br />
                {s.description}
              </li>
            ))}
          </ul>
        </div>

        <div className="kb-block">
          <h3>Service area</h3>
          <ul>
            {client.serviceArea.map((area) => (
              <li key={area}>{area}</li>
            ))}
          </ul>
        </div>

        <div className="kb-block">
          <h3>Hours</h3>
          <ul>
            {client.hours.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>

        <div className="kb-block">
          <h3>FAQs ({client.faqs.length})</h3>
          <ul>
            {client.faqs.map((faq) => (
              <li key={faq.q}>{faq.q}</li>
            ))}
          </ul>
        </div>
      </div>

      {client.policies?.emergency ? null : (
        <p className="callout callout-warn">
          No emergency rule set. If someone describes an active hazard, the assistant has nothing
          authoritative to tell them.
        </p>
      )}
    </>
  );
}