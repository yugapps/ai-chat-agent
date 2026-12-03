import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import type { ClientConfig, ClientInput, ClientPatch, ClientTheme } from '@/lib/types';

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
      theme: (() => {
        const raw = body.theme as ClientTheme | undefined;
        if (!raw) return undefined;
        return {
          primary: String(raw.primary ?? '').trim() || undefined,
          accent: String(raw.accent ?? '').trim() || undefined,
          bg: String(raw.bg ?? '').trim() || undefined,
          text: String(raw.text ?? '').trim() || undefined,
          surface: String(raw.surface ?? '').trim() || undefined,
          surfaceText: String(raw.surfaceText ?? '').trim() || undefined,
          border: String(raw.border ?? '').trim() || undefined,
          agentBg: String(raw.agentBg ?? '').trim() || undefined,
          focus: String(raw.focus ?? '').trim() || undefined,
          muted: String(raw.muted ?? '').trim() || undefined,
          footText: String(raw.footText ?? '').trim() || undefined,
        };
      })(),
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
  let body: { id?: string; active?: boolean; theme?: ClientTheme; email?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body.id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }

  const patch: ClientPatch = { id: body.id };
  if (body.active !== undefined) patch.active = body.active;
  if (body.theme !== undefined) patch.theme = body.theme;
  if (body.email !== undefined) patch.email = body.email;

  const updated = await getStore().updateClient(patch);
  return NextResponse.json({ client: updated ? publicView(updated) : null });
}

/**
 * Permanently removes a client, their leads, and any outstanding sign-in links.
 *
 * Requires the caller to echo the exact client name. That is deliberately more
 * friction than a normal action: there is no undo, and a client with real leads
 * is not something to lose to a misclick. Deactivating is the safe option for
 * a client who has simply churned.
 */
export async function DELETE(request: Request) {
  let body: { id?: string; confirm?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body.id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }

  const store = getStore();
  const client = await store.getClient(body.id);
  if (!client) {
    return NextResponse.json({ error: 'That client no longer exists' }, { status: 404 });
  }

  if ((body.confirm ?? '').trim().toLowerCase() !== client.name.trim().toLowerCase()) {
    return NextResponse.json(
      {
        error: 'Confirmation does not match the client name.',
        expected: client.name,
      },
      { status: 400 },
    );
  }

  try {
    const result = await store.deleteClient(client.id);
    if (!result.ok) {
      return NextResponse.json({ error: 'That client no longer exists' }, { status: 404 });
    }
    return NextResponse.json({
      ok: true,
      removed: {
        client: client.name,
        leads: result.leadsRemoved,
      },
    });
  } catch (err) {
    console.error('[clients] delete failed', err);
    return NextResponse.json(
      { error: 'Could not delete the client. Deactivating them instead is safe and reversible.' },
      { status: 500 },
    );
  }
}
