'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

type ServiceRow = { name: string; description: string; priceNote: string };
type FaqRow = { q: string; a: string };

const INDUSTRY_TONES: Record<string, string> = {
  'home services': 'Plainspoken and neighbourly. You are on a job site talking to someone local, not selling a car. Short sentences. Never pressure, never over-promise.',
  trades:
    'Plainspoken and neighbourly. You are on a job site talking to someone local, not selling a car. Short sentences. Never pressure, never over-promise.',
  professional:
    'Calm, clear, and professional. You speak to an adult dealing with something that matters to them. Reassuring without being cold, and never over-claiming.',
  medical:
    'Calm, warm, and careful. You must never give diagnosis or treatment advice. For anything clinical, offer to have the practice call them back.',
  legal:
    'Calm, plain, and careful. Never give legal advice or predict outcomes. Explain process only, and offer a callback with the attorney.',
};

const STARTER_SERVICES: Record<string, string[]> = {
  'home services': ['Service call', 'Installation', 'Emergency repair'],
  trades: ['Service call', 'Installation', 'Emergency repair'],
  professional: ['Initial consultation', 'Follow-up appointment', 'Second opinion'],
  medical: ['New patient visit', 'Routine appointment', 'Urgent concern'],
  legal: ['Free consultation', 'Case review', 'Follow-up'],
};

export default function ClientForm() {
  const router = useRouter();
  const [industry, setIndustry] = useState('home services');
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [greeting, setGreeting] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [tone, setTone] = useState(INDUSTRY_TONES['home services']);
  const [theme, setTheme] = useState({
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
  });
  const [serviceArea, setServiceArea] = useState(['']);
  const [hours, setHours] = useState([
    'Monday to Friday, 8:00am to 5:00pm',
    'Saturday, 9:00am to 1:00pm',
  ]);
  const [services, setServices] = useState<ServiceRow[]>([
    { name: '', description: '', priceNote: '' },
  ]);
  const [faqs, setFaqs] = useState<FaqRow[]>([{ q: '', a: '' }]);
  const [policies, setPolicies] = useState({
    emergency: '',
    payment: '',
    licensing: '',
    guarantees: '',
    cancellation: '',
  });

  const [status, setStatus] = useState<{ kind: 'idle' | 'busy' | 'error'; message?: string }>({
    kind: 'idle',
  });

  // Tracks whether the user has hand-edited the greeting, so the suggested
  // copy can keep following the business name until they take over.
  const [greetingLocked, setGreetingLocked] = useState(false);

  const suggestGreeting = (businessName: string) =>
    `Hi, I'm the ${businessName || 'team'} assistant. I can answer questions about our services, coverage, and hours. If you'd like a quote, I can grab your details and have someone call you back.`;

  const onNameChange = (value: string) => {
    setName(value);
    if (!greetingLocked) setGreeting(suggestGreeting(value));
  };

  const estimatedTokens = useMemo(() => {
    const words =
      tagline.length +
      services.reduce((n, s) => n + s.name.length + s.description.length + s.priceNote.length, 0) +
      faqs.reduce((n, f) => n + f.q.length + f.a.length, 0) +
      serviceArea.join(' ').length +
      hours.join(' ').length +
      tone.length;
    return Math.round(words / 0.75);
  }, [services, faqs, serviceArea, hours, tone]);

  const applyIndustry = (next: string) => {
    setIndustry(next);
    setTone(INDUSTRY_TONES[next] ?? INDUSTRY_TONES['home services']);
    const starters = STARTER_SERVICES[next] ?? [];
    setServices(
      starters.map((s) => ({ name: s, description: '', priceNote: '' })),
    );
    if (!greetingLocked) setGreeting(suggestGreeting(name));
  };

  const setListAt = <T,>(list: T[], index: number, value: T) =>
    list.map((item, i) => (i === index ? value : item));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus({ kind: 'busy' });

    try {
      const response = await fetch('/api/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          tagline,
          greeting,
          phone,
          email,
          serviceArea,
          hours,
          services,
          faqs,
          policies,
          tone,
          theme,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setStatus({ kind: 'error', message: data.error ?? 'Could not save the client.' });
        return;
      }

      router.push(`/?client=${data.client.id}&created=1`);
      router.refresh();
    } catch {
      setStatus({ kind: 'error', message: 'Network error. Check the server is running.' });
    }
  };

  return (
    <form className="onboard" onSubmit={submit}>
      <section className="panel">
        <div className="panel-head">
          <h2>1. The business</h2>
          <span className="mode-note">Required</span>
        </div>
        <div className="panel-body form-grid">
          <div className="field field-full">
            <label htmlFor="f-name">Business name</label>
            <input
              id="f-name"
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="Cedar and Stone Contracting"
              required
            />
          </div>

          <div className="field field-full">
            <label htmlFor="f-industry">What kind of business is it?</label>
            <select id="f-industry" value={industry} onChange={(e) => applyIndustry(e.target.value)}>
              <option value="home services">Home services / trades</option>
              <option value="professional">Professional practice</option>
              <option value="medical">Medical or dental</option>
              <option value="legal">Legal</option>
            </select>
            <p className="field-hint">
              This sets the agent&rsquo;s voice and safety rules. It also loads sensible starter
              services so you are not staring at a blank page.
            </p>
          </div>

          <div className="field field-full">
            <label htmlFor="f-tagline">One-line summary</label>
            <input
              id="f-tagline"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Renovations and additions, done properly the first time."
            />
            <p className="field-hint">Shows in the dashboard and shapes the agent&rsquo;s framing.</p>
          </div>

          <div className="field field-full">
            <div className="field-label-row">
              <label htmlFor="f-greeting">Opening message</label>
              {greetingLocked ? (
                <button
                  className="link-btn"
                  type="button"
                  onClick={() => {
                    setGreetingLocked(false);
                    setGreeting(suggestGreeting(name));
                  }}
                >
                  Use suggested
                </button>
              ) : (
                <span className="mode-note">Suggested</span>
              )}
            </div>
            <textarea
              id="f-greeting"
              rows={2}
              value={greeting}
              onChange={(e) => {
                setGreetingLocked(true);
                setGreeting(e.target.value);
              }}
              placeholder="Hi, I'm the Cedar and Stone assistant. Ask me about renovations, additions, or scheduling."
            />
            <p className="field-hint">
              The first thing every visitor reads. Keep it to two sentences: what it can help with,
              and that it can pass their details to a human. Edit the business name if it did not
              pre-fill correctly.
            </p>
          </div>

          <div className="field">
            <label htmlFor="f-phone">Phone</label>
            <input
              id="f-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(555) 014-2277"
              required
            />
            <p className="field-hint">The agent hands off to this number on urgent jobs.</p>
          </div>

          <div className="field">
            <label htmlFor="f-email">Notification email</label>
            <input
              id="f-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@thebusiness.com"
            />
            <p className="field-hint">Where leads should be sent once Resend is connected.</p>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>2. What they do</h2>
          <span className="mode-note">The core of the agent</span>
        </div>
        <div className="panel-body">
          <RepeatList
            label="Services"
            hint="The agent can only sell what it knows about. If a price is not listed, the agent will refuse to invent one and offer a callback instead."
            rows={services}
            onChange={setServices}
            makeEmpty={() => ({ name: '', description: '', priceNote: '' })}
            render={(row, i) => (
              <>
                <div className="field">
                  <label htmlFor={`s-name-${i}`}>Service name</label>
                  <input
                    id={`s-name-${i}`}
                    value={row.name}
                    onChange={(e) =>
                      setServices(setListAt(services, i, { ...row, name: e.target.value }))
                    }
                    placeholder="Kitchen renovation"
                  />
                </div>
                <div className="field">
                  <label htmlFor={`s-price-${i}`}>Pricing note</label>
                  <input
                    id={`s-price-${i}`}
                    value={row.priceNote}
                    onChange={(e) =>
                      setServices(setListAt(services, i, { ...row, priceNote: e.target.value }))
                    }
                    placeholder="Quoted after a free assessment"
                  />
                </div>
                <div className="field field-full">
                  <label htmlFor={`s-desc-${i}`}>What it involves</label>
                  <input
                    id={`s-desc-${i}`}
                    value={row.description}
                    onChange={(e) =>
                      setServices(setListAt(services, i, { ...row, description: e.target.value }))
                    }
                    placeholder="One or two plain sentences. What the customer actually gets."
                  />
                </div>
              </>
            )}
          />

          <RepeatList
            label="Service area"
            hint="One area per line. The agent will say it does not cover anywhere else."
            rows={serviceArea}
            onChange={setServiceArea}
            makeEmpty={() => ''}
            render={(row, i) => (
              <div className="field field-full">
                <label htmlFor={`a-${i}`}>Area {i + 1}</label>
                <input
                  id={`a-${i}`}
                  value={row}
                  onChange={(e) => setServiceArea(setListAt(serviceArea, i, e.target.value))}
                  placeholder="Brookfield"
                />
              </div>
            )}
          />

          <RepeatList
            label="Hours"
            hint="State emergency rules here, not in the policy field below."
            rows={hours}
            onChange={setHours}
            makeEmpty={() => ''}
            render={(row, i) => (
              <div className="field field-full">
                <label htmlFor={`h-${i}`}>Hours line {i + 1}</label>
                <input
                  id={`h-${i}`}
                  value={row}
                  onChange={(e) => setHours(setListAt(hours, i, e.target.value))}
                  placeholder="Sunday, emergency call-out only"
                />
              </div>
            )}
          />
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>3. Questions and policies</h2>
          <span className="mode-note">Optional but high value</span>
        </div>
        <div className="panel-body">
          <RepeatList
            label="FAQs"
            hint="The five questions a local owner gets asked most. These save you the most calls."
            rows={faqs}
            onChange={setFaqs}
            makeEmpty={() => ({ q: '', a: '' })}
            render={(row, i) => (
              <>
                <div className="field field-full">
                  <label htmlFor={`q-${i}`}>Question {i + 1}</label>
                  <input
                    id={`q-${i}`}
                    value={row.q}
                    onChange={(e) => setFaqs(setListAt(faqs, i, { ...row, q: e.target.value }))}
                    placeholder="Do you give free quotes?"
                  />
                </div>
                <div className="field field-full">
                  <label htmlFor={`a2-${i}`}>Answer</label>
                  <textarea
                    id={`a2-${i}`}
                    rows={2}
                    value={row.a}
                    onChange={(e) => setFaqs(setListAt(faqs, i, { ...row, a: e.target.value }))}
                    placeholder="Remote assessments are free. Fault-finding carries a diagnostic fee that comes off the repair total."
                  />
                </div>
              </>
            )}
          />

          <div className="form-grid policy-grid">
            {(
              [
                ['emergency', 'Emergency rule', 'The single most important field. Example: tell the visitor to leave the area and call emergency services if there is sparking, smoke, or a burning smell, then offer to dispatch.'],
                ['payment', 'Payment', 'Deposit terms, accepted methods, when the balance is due.'],
                ['licensing', 'Licensing and insurance', 'Licence wording and coverage. Do not invent a licence number.'],
                ['guarantees', 'Guarantee', 'Workmanship warranty length.'],
                ['cancellation', 'Cancellation', 'Notice period and any fee.'],
              ] as const
            ).map(([key, label, hint]) => (
              <div className="field field-full" key={key}>
                <label htmlFor={`p-${key}`}>{label}</label>
                <textarea
                  id={`p-${key}`}
                  rows={2}
                  value={policies[key]}
                  onChange={(e) => setPolicies({ ...policies, [key]: e.target.value })}
                  placeholder={hint}
                />
                <p className="field-hint">{hint}</p>
              </div>
            ))}
          </div>

          <div className="field field-full" style={{ marginTop: '1rem' }}>
            <label htmlFor="f-tone">Agent voice</label>
            <textarea
              id="f-tone"
              rows={3}
              value={tone}
              onChange={(e) => setTone(e.target.value)}
            />
            <p className="field-hint">Pre-filled from the industry you picked. Edit freely.</p>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>4. Widget colours</h2>
          <span className="mode-note">Optional &mdash; defaults match your agency brand</span>
        </div>
        <div className="panel-body">
          <p className="field-hint">
            These colours appear on the chat widget the client installs on their site.
            Leave them as-is to use your agency default, or pick colours that match the
            client&rsquo;s brand.
          </p>
          <div className="theme-grid-compact">
            <div className="theme-field-compact">
              <label htmlFor="cf-theme-primary">Primary</label>
              <input
                id="cf-theme-primary"
                type="color"
                value={theme.primary}
                onChange={(e) => setTheme((prev) => ({ ...prev, primary: e.target.value }))}
              />
              <p className="field-hint" style={{ marginTop: '0.2rem', fontSize: '0.68rem' }}>
                Launcher, header, visitor bubbles
              </p>
            </div>
            <div className="theme-field-compact">
              <label htmlFor="cf-theme-accent">Accent</label>
              <input
                id="cf-theme-accent"
                type="color"
                value={theme.accent}
                onChange={(e) => setTheme((prev) => ({ ...prev, accent: e.target.value }))}
              />
              <p className="field-hint" style={{ marginTop: '0.2rem', fontSize: '0.68rem' }}>
                Send button, status dot
              </p>
            </div>
            <div className="theme-field-compact">
              <label htmlFor="cf-theme-bg">Panel background</label>
              <input
                id="cf-theme-bg"
                type="color"
                value={theme.bg}
                onChange={(e) => setTheme((prev) => ({ ...prev, bg: e.target.value }))}
              />
              <p className="field-hint" style={{ marginTop: '0.2rem', fontSize: '0.68rem' }}>
                Open panel background
              </p>
            </div>
            <div className="theme-field-compact">
              <label htmlFor="cf-theme-text">Panel text</label>
              <input
                id="cf-theme-text"
                type="color"
                value={theme.text}
                onChange={(e) => setTheme((prev) => ({ ...prev, text: e.target.value }))}
              />
              <p className="field-hint" style={{ marginTop: '0.2rem', fontSize: '0.68rem' }}>
                Text inside the open panel
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="onboard-footer">
        <div>
          <p className="onboard-cost">
            Approx. {estimatedTokens.toLocaleString()} tokens of knowledge per message, about{' '}
            ${((estimatedTokens / 1_000_000) * 1).toFixed(3)} per turn on Haiku.
          </p>
          <p className="field-hint">
            Shorter knowledge base means lower cost and fewer confident mistakes.
          </p>
        </div>

        {status.kind === 'error' && (
          <p className="form-error" role="alert">
            {status.message}
          </p>
        )}

        <button className="btn btn-primary btn-lg" type="submit" disabled={status.kind === 'busy'}>
          {status.kind === 'busy' ? 'Creating...' : 'Create client and agent'}
        </button>
      </div>
    </form>
  );
}

function RepeatList<T>({
  label,
  hint,
  rows,
  onChange,
  makeEmpty,
  render,
}: {
  label: string;
  hint: string;
  rows: T[];
  onChange: (rows: T[]) => void;
  makeEmpty: () => T;
  render: (row: T, index: number) => React.ReactNode;
}) {
  return (
    <div className="repeat">
      <div className="repeat-head">
        <div>
          <h3>{label}</h3>
          <p className="field-hint">{hint}</p>
        </div>
        <button
          className="btn"
          type="button"
          onClick={() => onChange([...rows, makeEmpty()])}
        >
          Add
        </button>
      </div>

      <div className="repeat-rows">
        {rows.map((row, i) => (
          <div className="repeat-row" key={i}>
            {render(row, i)}
            {rows.length > 1 && (
              <button
                className="repeat-remove"
                type="button"
                aria-label={`Remove ${label} ${i + 1}`}
                onClick={() => onChange(rows.filter((_, x) => x !== i))}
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
