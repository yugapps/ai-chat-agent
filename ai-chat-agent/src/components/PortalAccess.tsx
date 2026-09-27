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
  const [copied, setCopied] = useState<'password' | 'link' | null>(null);
  const portalUrl = `${appUrl}/c/${clientId}`;

  const copy = (text: string, which: 'password' | 'link') => {
    // Clipboard access can be denied by the browser, and an unhandled
    // rejection here would look like the whole panel had broken. The password
    // is still on screen and selectable either way.
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopied(which);
        window.setTimeout(() => setCopied(null), 2000);
      })
      .catch(() => {
        setCopied(null);
        setState({ kind: 'error', message: 'Copy was blocked. Select the text and copy it manually.' });
      });
  };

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
        copy(data.password, 'password');
      } else {        setPassword('');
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
          <button className="btn" type="button" onClick={() => copy(portalUrl, 'link')}>
            {copied === 'link' ? 'Copied' : 'Copy link'}
          </button>
        </div>

        {password ? (
          <div className="callout callout-success portal-issued" style={{ marginTop: '1rem' }}>
            <strong>Send these two things to {clientName}</strong>
            <div className="issued-row">
              <span className="issued-label">Portal link</span>
              <code>{portalUrl}</code>
            </div>
            <div className="issued-row">
              <span className="issued-label">Password</span>
              <code className="issued-password">{password}</code>
              <button className="btn" type="button" onClick={() => copy(password, 'password')}>
                {copied === 'password' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="issued-note">
              Copied to your clipboard automatically. This is the only time the password is shown,
              because only a hash is stored. If you lose it, press the button below to issue a new
              one, which also signs the client out everywhere.
            </p>
          </div>
        ) : (
          active && (
            <p className="field-hint" style={{ marginTop: '1rem' }}>
              A password has already been issued for {clientName}, but it is not shown again. If you
              did not save it, press <strong>Generate a new password</strong> to issue a fresh one.
            </p>
          )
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
