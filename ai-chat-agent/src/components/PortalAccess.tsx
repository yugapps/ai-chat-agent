'use client';

import { useState } from 'react';

type Props = { clientId: string; clientName: string; enabled: boolean; appUrl: string };

/*
 * appUrl is passed in from the server component rather than derived from
 * `typeof window`, because branching on that produces different markup on the
 * server and the client, which React reports as a hydration mismatch.
 */
export default function PortalAccess({ clientId, clientName, enabled, appUrl }: Props) {
  const [state, setState] = useState<{ kind: 'idle' | 'busy' | 'error'; message?: string }>({
    kind: 'idle',
  });
  const [password, setPassword] = useState('');
  const [active, setActive] = useState(enabled);
  const portalUrl = `${appUrl}/c/${clientId}`;

  const call = async (action: 'grant' | 'revoke') => {
    setState({ kind: 'busy' });
    try {
      const res = await fetch('/api/portal/access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: clientId, action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setState({ kind: 'error', message: data.error ?? 'Something went wrong.' });
        return;
      }
      if (action === 'grant') {
        setPassword(data.password);
        setActive(true);
        setState({ kind: 'idle' });
      } else {
        setPassword('');
        setActive(false);
        setState({ kind: 'idle' });
      }
    } catch {
      setState({ kind: 'error', message: 'Could not reach the server.' });
    }
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Client portal access</h2>
        <span className={`pill ${active ? 'pill-live' : 'pill-off'}`}>
          {active ? 'Portal on' : 'No portal'}
        </span>
      </div>

      <div className="panel-body">
        <p className="install-lede">
          {clientName} signs in at their own link and sees only their own leads and knowledge
          base. They never see another client, and they never need your console password.
        </p>

        <div className="snippet-row">
          <code className="snippet">{portalUrl}</code>
          <button
            className="btn"
            type="button"
            onClick={() =>
              navigator.clipboard?.writeText(portalUrl).then(() =>
                setState({ kind: 'idle', message: 'Portal link copied.' }),
              )
            }
          >
            Copy link
          </button>
        </div>

        {password && (
          <div className="callout callout-success" style={{ marginTop: '1rem' }}>
            <strong>Password for {clientName}: {password}</strong>
            This is shown once and is not stored in plain text. Send it to them now and save it
            in your own password manager. If you lose it, generate a new one, which instantly
            signs out any existing sessions.
          </div>
        )}

        {state.message && !password && (
          <p className={state.kind === 'error' ? 'form-error' : 'field-hint'} role="status">
            {state.message}
          </p>
        )}

        <div className="portal-actions">
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => call('grant')}
            disabled={state.kind === 'busy'}
          >
            {active ? 'Generate a new password' : 'Create portal access'}
          </button>
          {active && (
            <button className="btn" type="button" onClick={() => call('revoke')} disabled={state.kind === 'busy'}>
              Turn off portal
            </button>
          )}
          <a className="btn" href={`/c/${clientId}`} target="_blank" rel="noreferrer">
            Preview as client
          </a>
        </div>
      </div>
    </section>
  );
}
