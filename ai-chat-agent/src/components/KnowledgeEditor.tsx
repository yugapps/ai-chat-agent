'use client';

import { POLICY_FIELDS, type PolicyKey } from '@/lib/knowledge';
import type { ClientPolicies, Faq, ServiceOffering } from '@/lib/types';

/*
 * One knowledge-base editor, used from two places: the agency console and the
 * client portal. It is controlled and renders no panel chrome or save button, so
 * each caller decides where it lives and how saving works.
 *
 * Keeping a single implementation matters more than it looks. Two hand-rolled
 * editors drift: someone adds a field to one, forgets the other, and clients
 * start finding settings that exist in the product but not in their portal.
 *
 * Both callers pass every field, including policies and tone, even when a field
 * is not rendered. Saving replaces the whole record, so an editor that quietly
 * omitted `policies` would blank out the emergency rule the moment anyone hit
 * save.
 */

export type KnowledgeValue = {
  tagline: string;
  greeting: string;
  phone: string;
  hours: string[];
  serviceArea: string[];
  services: ServiceOffering[];
  faqs: Faq[];
  policies: ClientPolicies;
  tone: string;
};

export const EMPTY_KNOWLEDGE: KnowledgeValue = {
  tagline: '',
  greeting: '',
  phone: '',
  hours: [],
  serviceArea: [],
  services: [],
  faqs: [],
  policies: {},
  tone: '',
};

type Props = {
  value: KnowledgeValue;
  onChange: (next: KnowledgeValue) => void;
  /**
   * Namespaces the generated input ids. The console and the portal can both be
   * mounted at once while developing, and duplicate ids would break label
   * clicking and confuse automated tests.
   */
  idPrefix?: string;
  /**
   * Leads with the rules instead of the basics. That is the better order for
   * the agency, where the emergency rule is the field most likely to be wrong.
   * The portal leads with the basics, which is what a client comes to change.
   */
  showAdvancedFirst?: boolean;
};

export default function KnowledgeEditor({
  value,
  onChange,
  idPrefix = 'kb',
  showAdvancedFirst = false,
}: Props) {
  const set = <K extends keyof KnowledgeValue>(key: K, v: KnowledgeValue[K]) =>
    onChange({ ...value, [key]: v });

  const rules = <PolicyFields idPrefix={idPrefix} policies={value.policies} tone={value.tone}
    onPolicy={(key, v) => onChange({ ...value, policies: { ...value.policies, [key]: v } })}
    onTone={(v) => set('tone', v)}
  />;

  return (
    <div className="kb-editor">
      {showAdvancedFirst && rules}

      <div className="form-grid">
        <div className="field field-full">
          <label htmlFor={`${idPrefix}-tagline`}>One-line summary</label>
          <input
            id={`${idPrefix}-tagline`}
            value={value.tagline}
            onChange={(e) => set('tagline', e.target.value)}
          />
        </div>
        <div className="field field-full">
          <label htmlFor={`${idPrefix}-greeting`}>Opening message</label>
          <textarea
            id={`${idPrefix}-greeting`}
            rows={2}
            value={value.greeting}
            onChange={(e) => set('greeting', e.target.value)}
          />
        </div>
        <div className="field field-full">
          <label htmlFor={`${idPrefix}-phone`}>Phone</label>
          <input
            id={`${idPrefix}-phone`}
            value={value.phone}
            onChange={(e) => set('phone', e.target.value)}
          />
        </div>
      </div>

      <RepeatEditor
        idPrefix={idPrefix}
        label="Opening hours"
        hint="One line per line. State emergency rules here."
        rows={value.hours}
        onChange={(hours) => set('hours', hours)}
      />
      <RepeatEditor
        idPrefix={idPrefix}
        label="Areas you cover"
        hint="One per line. Your assistant will say it does not cover anywhere else."
        rows={value.serviceArea}
        onChange={(serviceArea) => set('serviceArea', serviceArea)}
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
            onClick={() => set('services', [...value.services, { name: '', description: '' }])}
          >
            Add
          </button>
        </div>
        <div className="repeat-rows">
          {value.services.map((s, i) => (
            <div className="repeat-row" key={i}>
              <div className="field">
                <label htmlFor={`${idPrefix}-s-n-${i}`}>Name</label>
                <input
                  id={`${idPrefix}-s-n-${i}`}
                  value={s.name}
                  onChange={(e) =>
                    set(
                      'services',
                      value.services.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)),
                    )
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`${idPrefix}-s-p-${i}`}>Pricing note</label>
                <input
                  id={`${idPrefix}-s-p-${i}`}
                  value={s.priceNote ?? ''}
                  onChange={(e) =>
                    set(
                      'services',
                      value.services.map((x, j) =>
                        j === i ? { ...x, priceNote: e.target.value } : x,
                      ),
                    )
                  }
                  placeholder="Leave blank if you quote per job"
                />
              </div>
              <div className="field field-full">
                <label htmlFor={`${idPrefix}-s-d-${i}`}>What it involves</label>
                <input
                  id={`${idPrefix}-s-d-${i}`}
                  value={s.description}
                  onChange={(e) =>
                    set(
                      'services',
                      value.services.map((x, j) =>
                        j === i ? { ...x, description: e.target.value } : x,
                      ),
                    )
                  }
                />
              </div>
              {value.services.length > 1 && (
                <button
                  className="repeat-remove"
                  type="button"
                  aria-label={`Remove service ${i + 1}`}
                  onClick={() => set('services', value.services.filter((_, j) => j !== i))}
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
            onClick={() => set('faqs', [...value.faqs, { q: '', a: '' }])}
          >
            Add
          </button>
        </div>
        <div className="repeat-rows">
          {value.faqs.map((f, i) => (
            <div className="repeat-row" key={i}>
              <div className="field field-full">
                <label htmlFor={`${idPrefix}-f-q-${i}`}>Question</label>
                <input
                  id={`${idPrefix}-f-q-${i}`}
                  value={f.q}
                  onChange={(e) =>
                    set(
                      'faqs',
                      value.faqs.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)),
                    )
                  }
                />
              </div>
              <div className="field field-full">
                <label htmlFor={`${idPrefix}-f-a-${i}`}>Answer</label>
                <textarea
                  id={`${idPrefix}-f-a-${i}`}
                  rows={2}
                  value={f.a}
                  onChange={(e) =>
                    set(
                      'faqs',
                      value.faqs.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)),
                    )
                  }
                />
              </div>
              {value.faqs.length > 1 && (
                <button
                  className="repeat-remove"
                  type="button"
                  aria-label={`Remove question ${i + 1}`}
                  onClick={() => set('faqs', value.faqs.filter((_, j) => j !== i))}
                >
                  &times;
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {!showAdvancedFirst && rules}
    </div>
  );
}

function PolicyFields({
  idPrefix,
  policies,
  tone,
  onPolicy,
  onTone,
}: {
  idPrefix: string;
  policies: ClientPolicies;
  tone: string;
  onPolicy: (key: PolicyKey, value: string) => void;
  onTone: (value: string) => void;
}) {
  return (
    <div className="repeat">
      <div className="repeat-head">
        <div>
          <h3>Rules</h3>
          <p className="field-hint">
            The emergency rule is what the assistant says when someone describes an active
            hazard. Leaving it blank is allowed, but the assistant will then try to handle the
            situation itself.
          </p>
        </div>
      </div>
      <div className="repeat-rows">
        {POLICY_FIELDS.map((p) => (
          <div className="repeat-row" key={p.key}>
            <div className="field field-full">
              <label htmlFor={`${idPrefix}-pol-${p.key}`}>{p.label}</label>
              <textarea
                id={`${idPrefix}-pol-${p.key}`}
                rows={2}
                value={policies[p.key] ?? ''}
                onChange={(e) => onPolicy(p.key, e.target.value)}
              />
              <p className="field-hint">{p.hint}</p>
            </div>
          </div>
        ))}
        <div className="repeat-row">
          <div className="field field-full">
            <label htmlFor={`${idPrefix}-tone`}>Tone of voice</label>
            <textarea
              id={`${idPrefix}-tone`}
              rows={2}
              value={tone}
              onChange={(e) => onTone(e.target.value)}
              placeholder="Plain, friendly, local. Never pushy."
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function RepeatEditor({
  idPrefix,
  label,
  hint,
  rows,
  onChange,
}: {
  idPrefix: string;
  label: string;
  hint: string;
  rows: string[];
  onChange: (rows: string[]) => void;
}) {
  // Ids must be safe to use in a label[for] and in test selectors, so slug the
  // label instead of interpolating the raw text.
  const idBase = `${idPrefix}-r-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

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