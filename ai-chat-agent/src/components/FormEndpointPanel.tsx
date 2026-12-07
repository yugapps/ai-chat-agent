'use client';

import { useState } from 'react';

type Props = {
  appUrl: string;
  clientId: string;
  clientName: string;
  clientEmail: string;
};

export default function FormEndpointPanel({ appUrl, clientId, clientName, clientEmail }: Props) {
  const [copied, setCopied] = useState(false);
  const [notificationEmail, setNotificationEmail] = useState(clientEmail);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'ok' | 'error'>('idle');

  const endpoint = `${appUrl.replace(/\/$/, '')}/api/forms/${encodeURIComponent(clientId)}/submit`;

  const snippet = `<form action="${endpoint}" method="POST">
  <input type="text" name="name" placeholder="Your name" required />
  <input type="tel" name="phone" placeholder="Phone number" />
  <input type="email" name="email" placeholder="Email address" />
  <textarea name="message" placeholder="How can we help?"></textarea>
  <!-- Honeypot: leave empty. Bots that fill it are silently dropped. -->
  <input type="text" name="website" style="position:absolute;left:-9999px" aria-hidden="true" />
  <button type="submit">Send</button>
</form>`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(endpoint);
    } catch {
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const saveEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveStatus('idle');

    try {
      const res = await fetch('/api/clients', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: clientId, email: notificationEmail.trim() }),
      });

      if (!res.ok) {
        setSaveStatus('error');
        setSaving(false);
        return;
      }

      setSaveStatus('ok');
      setSaving(false);
      window.setTimeout(() => setSaveStatus('idle'), 2000);
    } catch {
      setSaveStatus('error');
      setSaving(false);
    }
  };

  const [testStatus, setTestStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const sendTest = async () => {
    setTestStatus({ ok: true, text: 'Sending...' });
    try {
      const res = await fetch('/api/clients/test-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: clientId }),
      });
      const data = await res.json();
      setTestStatus(res.ok ? { ok: true, text: `Test email sent to ${data.to}. Check the inbox and spam folder.` } : { ok: false, text: data.error ?? 'Send failed.' });
    } catch {
      setTestStatus({ ok: false, text: 'Could not reach the server.' });
    }
  };

  const isLocal =
    appUrl.includes('localhost') || appUrl.includes('127.0.0.1') || appUrl.startsWith('/');

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Form endpoint for {clientName}</h2>
        <span className="mode-note">One URL</span>
      </div>

      <div className="panel-body">
        {isLocal && (
          <div className="callout callout-warn" role="status">
            <strong>This app is running locally.</strong> A public website cannot reach{' '}
            <code>localhost</code>, so this endpoint will not work for visitors yet. Deploy to
            Vercel first, then set <code>NEXT_PUBLIC_APP_URL</code> to your live domain.
          </div>
        )}

        <p className="install-lede">
          Copy this URL and use it as the <code>action</code> on any website&rsquo;s HTML form.
          Submissions land in this client&rsquo;s lead list alongside AI-chat leads.
        </p>

        <div className="snippet-row">
          <code className="snippet">{endpoint}</code>
          <button className="btn btn-primary" type="button" onClick={copy}>
            {copied ? 'Copied' : 'Copy endpoint'}
          </button>
        </div>

        <form className="field-grid" onSubmit={saveEmail}>
          <div className="field">
            <label htmlFor="fe-email">Notification email</label>
            <input
              id="fe-email"
              type="email"
              value={notificationEmail}
              onChange={(e) => setNotificationEmail(e.target.value)}
              autoComplete="email"
              placeholder="you@clientbusiness.com"
            />
            <p className="field-hint">
              Every time a form submission comes in, an email notification is sent to this
              address. Leave blank to use the agency default.
            </p>
          </div>
          <button
            className="btn btn-primary"
            type="submit"
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save email'}
          </button>
          <button className="btn" type="button" onClick={sendTest} disabled={testStatus?.text === 'Sending...'} style={{ marginLeft: '0.5rem' }}>
            Send test email
          </button>
          {testStatus && testStatus.text !== 'Sending...' && (
            <p className={testStatus.ok ? 'callout callout-success' : 'callout callout-warn'} style={{ marginTop: '0.6rem', fontSize: '0.76rem' }} role="status">
              {testStatus.text}
            </p>
          )}
          {saveStatus === 'ok' && (
            <p className="callout callout-success" style={{ marginTop: '0.6rem', fontSize: '0.76rem' }}>
              Email saved. Form notifications will go here.
            </p>
          )}
          {saveStatus === 'error' && (
            <p className="callout" style={{ borderColor: 'var(--coral)', marginTop: '0.6rem', fontSize: '0.76rem' }}>
              Could not save. Try again.
            </p>
          )}
        </form>

        <details className="example">
          <summary>Example HTML form to paste on your site</summary>
          <pre className="code">{snippet}</pre>
          <p className="form-note">
            The <code>website</code> field is a honeypot&mdash;keep it hidden with CSS. If a bot
            fills it in, the submission is silently dropped.
          </p>
        </details>

        <ol className="install-steps">
          <li>
            <strong>Paste the example form</strong> into the client&rsquo;s website (WordPress,
            Squarespace, Wix, GoHighLevel &mdash; look for &ldquo;custom HTML&rdquo; or
            &ldquo;embed code&rdquo;).
          </li>
          <li>
            <strong>Change the <code>action</code> URL</strong> to the endpoint copied above.
          </li>
          <li>
            <strong>Submit a test.</strong> The lead appears in this dashboard under &ldquo;Captured
            leads&rdquo; with source &ldquo;form&rdquo;.
          </li>
        </ol>
      </div>
    </section>
  );
}
