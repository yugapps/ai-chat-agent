'use client';

import { useState } from 'react';

type Props = {
  appUrl: string;
  clientId: string;
  clientName: string;
  widgetKey?: string;
};

export default function InstallPanel({ appUrl, clientId, clientName, widgetKey }: Props) {
  const [copied, setCopied] = useState(false);

  const isLocal =
    appUrl.includes('localhost') || appUrl.includes('127.0.0.1') || appUrl.startsWith('/');

  const src = `${appUrl}/widget.js?client=${encodeURIComponent(clientId)}${
    widgetKey ? `&key=${encodeURIComponent(widgetKey)}` : ''
  }`;

  const snippet = `<script src="${src}" async></script>`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
    } catch {
      // Clipboard can be blocked; the code is selectable as a fallback.
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Install on {clientName}</h2>
        <span className="mode-note">One line</span>
      </div>

      <div className="panel-body">
        {isLocal && (
          <div className="callout callout-warn" role="status">
            <strong>This app is still running locally.</strong> A client site cannot reach{' '}
            <code>localhost</code>, so this snippet will not work for them yet. Deploy to Vercel
            first, then set <code>NEXT_PUBLIC_APP_URL</code> to your live domain and reload this
            page. The code below updates itself.
          </div>
        )}

        <p className="install-lede">
          The widget is hosted on this app. There is nothing to download or upload. Paste this line
          into the client&rsquo;s website and their chat agent goes live.
        </p>

        <div className="snippet-row">
          <code className="snippet">{snippet}</code>
          <button className="btn btn-primary" type="button" onClick={copy}>
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <ol className="install-steps">
          <li>
            <strong>Open the client&rsquo;s website source.</strong> In their CMS (WordPress,
            Squarespace, Wix, GoHighLevel) look for a field called{' '}
            <em>header scripts</em>, <em>custom code</em>, or <em>inject code</em>. Squarespace and
            GoHighLevel both have this under Settings.
          </li>
          <li>
            <strong>Paste the line above</strong> into the head or body of the site.
          </li>
          <li>
            <strong>Save, then reload their site.</strong> The chat button appears in the
            bottom-right corner. It takes about a second to appear.
          </li>
        </ol>

        <div className="callout callout-info">
          <strong>Still not showing?</strong> Three usual causes: the paste landed in a content
          field instead of a code field, a caching or CDN plugin is serving a stale page, or the
          site has a Content Security Policy that blocks external scripts from{' '}
          <code>{new URL(appUrl).host}</code>. Open the browser console on their site and the
          console will name the blocker.
        </div>
      </div>
    </section>
  );
}
