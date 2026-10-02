import type { ClientInput } from './types';

/**
 * Shared validation for knowledge-base edits.
 *
 * Both the admin console and the client portal write through this, so a client
 * and you cannot end up with two different rules about what is editable or how
 * long a field may be. The admin console uses it too rather than trusting the
 * browser to have validated anything.
 */

export const KB_LIMITS = {
  tagline: 300,
  greeting: 600,
  phone: 40,
  tone: 600,
  hours: 30,
  serviceArea: 40,
  services: 40,
  faqs: 40,
  serviceName: 120,
  serviceDescription: 600,
  servicePriceNote: 300,
  faqQuestion: 200,
  faqAnswer: 800,
  policy: 1200,
} as const;

const POLICY_KEYS = [
  'emergency',
  'payment',
  'licensing',
  'guarantees',
  'cancellation',
] as const;

export type PolicyKey = (typeof POLICY_KEYS)[number];

export function sanitiseKnowledgePatch(
  patch: Record<string, unknown>,
): Partial<ClientInput> {
  const out: Record<string, unknown> = {};

  if (typeof patch.tagline === 'string') out.tagline = patch.tagline.slice(0, KB_LIMITS.tagline);
  if (typeof patch.greeting === 'string') out.greeting = patch.greeting.slice(0, KB_LIMITS.greeting);
  if (typeof patch.phone === 'string') out.phone = patch.phone.slice(0, KB_LIMITS.phone);
  if (typeof patch.tone === 'string') out.tone = patch.tone.slice(0, KB_LIMITS.tone);

  if (Array.isArray(patch.hours)) {
    out.hours = patch.hours
      .map((h) => String(h ?? '').trim().slice(0, 120))
      .filter(Boolean)
      .slice(0, KB_LIMITS.hours);
  }

  if (Array.isArray(patch.serviceArea)) {
    out.serviceArea = patch.serviceArea
      .map((a) => String(a ?? '').trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, KB_LIMITS.serviceArea);
  }

  if (Array.isArray(patch.services)) {
    out.services = patch.services
      .map((s) => {
        const row = (s ?? {}) as Record<string, unknown>;
        const name = String(row.name ?? '').trim().slice(0, KB_LIMITS.serviceName);
        if (!name) return null;
        const priceNote = String(row.priceNote ?? '').trim().slice(0, KB_LIMITS.servicePriceNote);
        return {
          name,
          description: String(row.description ?? '')
            .trim()
            .slice(0, KB_LIMITS.serviceDescription),
          priceNote: priceNote || undefined,
        };
      })
      .filter((s): s is NonNullable<typeof s> => s !== null)
      .slice(0, KB_LIMITS.services);
  }

  if (Array.isArray(patch.faqs)) {
    out.faqs = patch.faqs
      .map((f) => {
        const row = (f ?? {}) as Record<string, unknown>;
        const q = String(row.q ?? '').trim().slice(0, KB_LIMITS.faqQuestion);
        const a = String(row.a ?? '').trim().slice(0, KB_LIMITS.faqAnswer);
        return q && a ? { q, a } : null;
      })
      .filter((f): f is NonNullable<typeof f> => f !== null)
      .slice(0, KB_LIMITS.faqs);
  }

  if (patch.policies && typeof patch.policies === 'object') {
    const incoming = patch.policies as Record<string, unknown>;
    const policies: Record<string, string | undefined> = {};
    for (const key of POLICY_KEYS) {
      if (key in incoming) {
        const value = String(incoming[key] ?? '')
          .trim()
          .slice(0, KB_LIMITS.policy);
        policies[key] = value || undefined;
      }
    }
    out.policies = policies;
  }

  return out as Partial<ClientInput>;
}

export const POLICY_FIELDS: {
  key: PolicyKey;
  label: string;
  hint: string;
}[] = [
  {
    key: 'emergency',
    label: 'Emergency rule',
    hint: 'The single most important field. This is what the agent says when someone describes an active hazard.',
  },
  {
    key: 'payment',
    label: 'Payment',
    hint: 'Deposit terms, accepted methods, when the balance is due.',
  },
  {
    key: 'licensing',
    label: 'Licensing and insurance',
    hint: 'Wording only. Never record a licence number here, the agent must not invent one.',
  },
  {
    key: 'guarantees',
    label: 'Guarantee',
    hint: 'Workmanship warranty length.',
  },
  {
    key: 'cancellation',
    label: 'Cancellation',
    hint: 'Notice period and any fee.',
  },
];