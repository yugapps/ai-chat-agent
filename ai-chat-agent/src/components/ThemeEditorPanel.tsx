'use client';

import { useState } from 'react';

/**
 * The subset of ClientConfig the theme editor needs. Kept deliberately narrow
 * so the server component can pass only public data (no portalHash).
 */
export type ThemeClient = {
  id: string;
  name: string;
  theme?: Record<string, string | undefined>;
};

type ThemeField = {
  key: keyof ThemeValues;
  label: string;
  hint: string;
  previewTarget: 'launcher' | 'accent' | 'bg' | 'text' | 'surface' | 'border' | 'agent' | 'focus' | 'muted' | 'foot';
};

type ThemeValues = {
  primary: string;
  accent: string;
  bg: string;
  text: string;
  surface: string;
  surfaceText: string;
  border: string;
  agentBg: string;
  focus: string;
  muted: string;
  footText: string;
};

const DEFAULTS: ThemeValues = {
  primary: '#1d2924',
  accent: '#d7f25a',
  bg: '#f7f3ea',
  text: '#1d2924',
  surface: '#ffffff',
  surfaceText: '#3c4d46',
  border: '#d9d2c4',
  agentBg: '#eae4d7',
  focus: '#c4552a',
  muted: '#6c7d76',
  footText: '#8b9993',
};

const FIELDS: ThemeField[] = [
  {
    key: 'primary',
    label: 'Primary colour',
    hint: 'Launcher button, header, and visitor message bubbles.',
    previewTarget: 'launcher',
  },
  {
    key: 'accent',
    label: 'Accent colour',
    hint: 'Send button, status dot, and pulse animation.',
    previewTarget: 'accent',
  },
  {
    key: 'bg',
    label: 'Panel background',
    hint: 'The main colour of the open chat panel.',
    previewTarget: 'bg',
  },
  {
    key: 'text',
    label: 'Panel text',
    hint: 'Headings and body text inside the open panel.',
    previewTarget: 'text',
  },
  {
    key: 'surface',
    label: 'Surface background',
    hint: 'White surfaces: suggestions chips, composer, footer.',
    previewTarget: 'surface',
  },
  {
    key: 'surfaceText',
    label: 'Surface text',
    hint: 'Text on white surfaces such as chips and the composer.',
    previewTarget: 'text',
  },
  {
    key: 'border',
    label: 'Border colour',
    hint: 'Input fields, chip borders, and recovery button borders.',
    previewTarget: 'border',
  },
  {
    key: 'agentBg',
    label: 'Agent message bubble',
    hint: 'Background of messages the assistant sends.',
    previewTarget: 'agent',
  },
  {
    key: 'focus',
    label: 'Focus ring',
    hint: 'Keyboard focus outline on buttons and inputs.',
    previewTarget: 'focus',
  },
  {
    key: 'muted',
    label: 'Muted text',
    hint: 'Secondary text such as status dots and small labels.',
    previewTarget: 'muted',
  },
  {
    key: 'footText',
    label: 'Footer text',
    hint: 'The "Powered by Good Influence AI" line at the bottom.',
    previewTarget: 'foot',
  },
];

function fromClient(c: ThemeClient): ThemeValues {
  const t = c.theme ?? {};
  return {
    primary: (t.primary as string) ?? DEFAULTS.primary,
    accent: (t.accent as string) ?? DEFAULTS.accent,
    bg: (t.bg as string) ?? DEFAULTS.bg,
    text: (t.text as string) ?? DEFAULTS.text,
    surface: (t.surface as string) ?? DEFAULTS.surface,
    surfaceText: (t.surfaceText as string) ?? DEFAULTS.surfaceText,
    border: (t.border as string) ?? DEFAULTS.border,
    agentBg: (t.agentBg as string) ?? DEFAULTS.agentBg,
    focus: (t.focus as string) ?? DEFAULTS.focus,
    muted: (t.muted as string) ?? DEFAULTS.muted,
    footText: (t.footText as string) ?? DEFAULTS.footText,
  };
}

export default function ThemeEditorPanel({ client }: { client: ThemeClient }) {
  const [values, setValues] = useState<ThemeValues>(() => fromClient(client));
  const [state, setState] = useState<{
    kind: 'idle' | 'busy' | 'ok' | 'error';
    message?: string;
  }>({ kind: 'idle' });

  const dirty = JSON.stringify(values) !== JSON.stringify(fromClient(client));

  const setField = (key: keyof ThemeValues, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const save = async () => {
    setState({ kind: 'busy' });
    try {
      const res = await fetch('/api/clients/theme', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: client.id, theme: values }),
      });
      const data = await res.json();
      if (!res.ok) {
        setState({ kind: 'error', message: data.error ?? 'Could not save.' });
        return;
      }
      setState({ kind: 'ok', message: 'Widget colours saved. Their site updates straight away.' });
      window.setTimeout(() => window.location.reload(), 900);
    } catch {
      setState({ kind: 'error', message: 'Could not reach the server.' });
    }
  };

  const reset = () => {
    setValues(fromClient(client));
    setState({ kind: 'idle' });
  };

  const contrastText = (bg: string): string => {
    // Rough luminance check to pick black or white text on a colour swatch.
    const c = bg.slice(1);
    const r = parseInt(c.substring(0, 2), 16);
    const g = parseInt(c.substring(2, 4), 16);
    const b = parseInt(c.substring(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.6 ? '#000000' : '#ffffff';
  };

  if (!client.theme) {
    // Still show the editor so the user can create a theme from scratch.
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Widget colours</h2>
        <span className="mode-note">{client.name}</span>
      </div>
      <div className="panel-body">
        <p className="portal-hint">
          Pick the colours for the chat widget that goes on {client.name}&rsquo;s site. The
          preview below shows how the launcher button will look. Changes are live
          as soon as you save &mdash; no code changes needed on the client&rsquo;s site.
        </p>

        {/* Live preview */}
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', alignItems: 'flex-end' }}>
          <div
            style={{
              position: 'relative',
              width: '60px',
              height: '60px',
              borderRadius: '50%',
              background: values.primary,
              color: values.accent,
              display: 'grid',
              placeItems: 'center',
              boxShadow: '0 10px 30px rgba(20,35,30,0.28)',
              cursor: 'pointer',
            }}
            title='Launcher preview'
          >
            <svg
              width="26"
              height="26"
              fill="none"
              stroke={values.accent}
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="6" y="3" width="12" height="13" rx="3" ry="3" />
              <circle cx="9" cy="7" r="1" />
              <circle cx="15" cy="7" r="1" />
              <path d="M10 13h4" />
              <path d="M12 1V4" />
              <circle cx="12" cy="2" r="0.7" fill={values.accent} />
            </svg>
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--ink-faint)', lineHeight: 1.5, maxWidth: '26rem' }}>
            <strong>Launcher button</strong> uses primary for its background and accent
            for its icon. When open, the panel header uses primary, the status dot and
            send button use accent, and visitor bubbles use primary.
          </div>
        </div>

        <div className="theme-grid">
          {FIELDS.map((field) => {
            const swatchText = contrastText(values[field.key]);
            return (
              <div key={field.key} className="theme-field">
                <div className="theme-field-head">
                  <label htmlFor={`theme-${field.key}`}>{field.label}</label>
                  <input
                    id={`theme-${field.key}`}
                    type="color"
                    value={values[field.key]}
                    onChange={(e) => setField(field.key, e.target.value)}
                    title={field.label}
                  />
                </div>
                <p className="field-hint">{field.hint}</p>
                <div className="theme-input-row">
                  <input
                    type="text"
                    value={values[field.key]}
                    onChange={(e) => setField(field.key, e.target.value)}
                    placeholder="Hex code"
                    style={{
                      background: values[field.key],
                      color: swatchText,
                      borderColor: swatchText,
                    }}
                  />
                  <span className="theme-swatch" style={{ background: values[field.key] }} />
                </div>
              </div>
            );
          })}
        </div>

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
            {state.kind === 'busy' ? 'Saving...' : 'Save widget colours'}
          </button>
          <button
            className="btn"
            type="button"
            disabled={state.kind === 'busy'}
            onClick={reset}
          >
            {dirty ? 'Discard changes' : 'Close'}
          </button>
        </div>
      </div>
    </section>
  );
}
