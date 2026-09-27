import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import type { ClientConfig, ClientInput } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Strip anything secret before a client config leaves the server.
 *
 * /api/clients is deliberately public so the embedded widget can read the
 * business name, so this is the only place portalHash is kept from escaping.
 */
function publicView(client: ClientConfig) {
  const { portalHash: _hash, ...safe } = client;
  return { ...safe, portalEnabled: Boolean(client.portalEnabled) };
}

export async function GET() {
  const clients = await getStore().getClients();
  return NextResponse.json({ clients: clients.map(publicView) });
}

type ValidationResult = { value?: ClientInput; error?: string };

function cleanList(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  return values.map((v) => String(v ?? '').trim()).filter(Boolean);
}

/**
 * The agent can only be as useful as the knowledge base. Name, phone, at least
 * one service, and at least one service area are the minimum for a working
 * agent, so we refuse to create a client that cannot answer anything useful.
 */
function validate(body: Record<string, unknown>): ValidationResult {
  const name = String(body.name ?? '').trim();
  const phone = String(body.phone ?? '').trim();

  if (!name) return { error: 'Business name is required.' };
  if (!phone) return { error: 'A phone number is required so the agent can hand off calls.' };

  const services = (Array.isArray(body.services) ? body.services : [])
    .map((s) => {
      const row = (s ?? {}) as Record<string, unknown>;
      const serviceName = String(row.name ?? '').trim();
      if (!serviceName) return null;
      return {
        name: serviceName,
        description: String(row.description ?? '').trim(),
        priceNote: String(row.priceNote ?? '').trim() || undefined,
      };
    })
    .filter((s): s is NonNullable<typeof s> => s !== null);

  if (services.length === 0) {
    return { error: 'Add at least one service, otherwise the agent cannot answer anything.' };
  }

  const serviceArea = cleanList(body.serviceArea);
  if (serviceArea.length === 0) {
    return { error: 'Add at least one service area so the agent knows where it works.' };
  }

  const faqs = (Array.isArray(body.faqs) ? body.faqs : [])
    .map((f) => {
      const row = (f ?? {}) as Record<string, unknown>;
      const q = String(row.q ?? '').trim();
      const a = String(row.a ?? '').trim();
      return q && a ? { q, a } : null;
    })
    .filter((f): f is NonNullable<typeof f> => f !== null);

  const policies = (body.policies ?? {}) as Record<string, unknown>;

  return {
    value: {
      name,
      phone,
      tagline: String(body.tagline ?? '').trim(),
      greeting: String(body.greeting ?? '').trim(),
      email: String(body.email ?? '').trim(),
      serviceArea,
      hours: cleanList(body.hours),
      services,
      faqs,
      policies: {
        emergency: String(policies.emergency ?? '').trim() || undefined,
        payment: String(policies.payment ?? '').trim() || undefined,
        licensing: String(policies.licensing ?? '').trim() || undefined,
        guarantees: String(policies.guarantees ?? '').trim() || undefined,
        cancellation: String(policies.cancellation ?? '').trim() || undefined,
      },
      tone: String(body.tone ?? '').trim(),
    },
  };
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { value, error } = validate(body);
  if (error || !value) {
    return NextResponse.json({ error: error ?? 'Invalid client' }, { status: 400 });
  }

  try {
    const client = await getStore().createClient(value);
    return NextResponse.json({ client: publicView(client) }, { status: 201 });
  } catch (err) {
    console.error('[clients] create failed', err);
    return NextResponse.json(
      { error: 'Could not save the client. Check the storage configuration.' },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  let body: { id?: string; active?: boolean };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body.id || typeof body.active !== 'boolean') {
    return NextResponse.json({ error: 'id and active are required' }, { status: 400 });
  }

  const updated = await getStore().setClientActive(body.id, body.active);
  return NextResponse.json({ client: updated ? publicView(updated) : null });
}
