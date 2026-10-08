'use client';

import { useState } from 'react';

/**
 * The enquiry form on the public product page.
 *
 * Deliberately short. Five fields, one submit. A tradesperson is reading this on
 * a phone between jobs, so every field we add costs completions. The message box
 * is optional for the same reason.
 *
 * The honeypot is a real input, visually hidden but not display:none, because
 * some bots skip those. It is labelled and auto-completed away from humans, and
 * never rendered to anyone who is not a bot.
 */

const EMPTY = { name: '', business: '', email: '', phone: '', area: '', message: '', website: '' };

export default function EnquiryForm() {
  const [values, setValues] = useState(EMPTY);
  const [state, setState] = useState<{
    kind: 'idle' | 'busy' | 'ok' | 'error';
    message?: string;
  }>({ kind: 'idle' });

  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setState({ kind: 'busy' });

    try {
      const res = await fetch('/api/prospects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, source: 'ai-chat' }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setState({ kind: 'error', message: data.error ?? 'Something went wrong. Please try again.' });
        return;
      }

      setValues(EMPTY);
      setState({
        kind: 'ok',
        message:
          'Thank you. We will be in touch within one working day, usually sooner. If it is urgent, call the number on your website and mention you found us here.',
      });
    } catch {
      setState({ kind: 'error', message: 'Could not reach us. Please check your connection and try again.' });
    }
  };

  return (
    <form className="enquiry" onSubmit={submit} noValidate>
      <div className="enquiry-grid">
        <div className="field">
          <label htmlFor="p-name">Your name</label>
          <input id="p-name" required value={values.name} onChange={set('name')} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="p-business">Business name</label>
          <input id="p-business" value={values.business} onChange={set('business')} autoComplete="organization" />
        </div>
        <div className="field">
          <label htmlFor="p-email">Email</label>
          <input id="p-email" type="email" value={values.email} onChange={set('email')} autoComplete="email" inputMode="email" />
        </div>
        <div className="field">
          <label htmlFor="p-phone">Phone</label>
          <input id="p-phone" type="tel" value={values.phone} onChange={set('phone')} autoComplete="tel" inputMode="tel" />
        </div>
        <div className="field field-full">
          <label htmlFor="p-area">Where do you work?</label>
          <input
            id="p-area"
            value={values.area}
            onChange={set('area')}
            placeholder="Newark, Nottingham and surrounding"
          />
        </div>
        <div className="field field-full">
          <label htmlFor="p-message">
            Anything else? <span className="field-optional">Optional</span>
          </label>
          <textarea
            id="p-message"
            rows={3}
            value={values.message}
            onChange={set('message')}
            placeholder="What you sell, and how many enquiries you think you are losing."
          />
        </div>
      </div>

      {/*
        Honeypot. Not display:none and not type=hidden, because the bots that
        fill these in generally skip those but do submit text inputs.
      */}
      <div className="hp" aria-hidden="true">
        <label htmlFor="p-website">Website</label>
        <input
          id="p-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={set('website')}
        />
      </div>

      {state.message && (
        <p
          className={`callout ${state.kind === 'ok' ? 'callout-success' : 'callout-warn'}`}
          role="status"
        >
          {state.message}
        </p>
      )}

      <button className="btn btn-primary btn-lg" type="submit" disabled={state.kind === 'busy'}>
        {state.kind === 'busy' ? 'Sending...' : 'Get a quote'}
      </button>
      <p className="enquiry-note">
        No card details, no commitment. We will tell you what it costs and what it would take
        before you spend anything.
      </p>
    </form>
  );
}