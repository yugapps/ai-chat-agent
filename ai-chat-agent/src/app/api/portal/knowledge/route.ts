import { NextResponse, type NextRequest } from 'next/server';
import { getPortalSession } from '@/lib/portal-auth';
import { getStore } from '@/lib/store';
import type { ClientInput } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_LENGTHS = { services: 40, faqs: 40, serviceArea: 40, hours: 30 };

/**
 * Lets a client edit the knowledge base that drives their own agent. This is
 * the difference between a product you maintain for them and one they keep
 * paying for.
 */
export async function PATCH(request: NextRequest) {
  let body: { clientId?: string; patch?: Partial<ClientInput> };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const { clientId, patch } = body;
  if (!clientId || !patch) {
    return NextResponse.json({ error: 'clientId and patch are required' }, { status: 400 });
  }

  const session = await getPortalSession(request, clientId);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Only these fields are editable by a client. Identity, status, and portal
  // credentials are not.
  const editable: Partial<ClientInput> = {};
  if (typeof patch.tagline === 'string') editable.tagline = patch.tagline.slice(0, 300);
  if (typeof patch.greeting === 'string') editable.greeting = patch.greeting.slice(0, 600);
  if (typeof patch.phone === 'string') editable.phone = patch.phone.slice(0, 40);
  if (Array.isArray(patch.hours)) {
    editable.hours = patch.hours
      .map((h) => String(h).slice(0, 120))
      .filter(Boolean)
      .slice(0, MAX_LENGTHS.hours);
  }
  if (Array.isArray(patch.serviceArea)) {
    editable.serviceArea = patch.serviceArea
      .map((a) => String(a).slice(0, 80))
      .filter(Boolean)
      .slice(0, MAX_LENGTHS.serviceArea);
  }
  if (Array.isArray(patch.services)) {
    editable.services = patch.services
      .map((s) => {
        const row = (s ?? {}) as Record<string, unknown>;
        const name = String(row.name ?? '').trim().slice(0, 120);
        if (!name) return null;
        return {
          name,
          description: String(row.description ?? '').slice(0, 600),
          priceNote: String(row.priceNote ?? '').slice(0, 300) || undefined,
        };
      })
      .filter((s): s is NonNullable<typeof s> => s !== null)
      .slice(0, MAX_LENGTHS.services);
  }
  if (Array.isArray(patch.faqs)) {
    editable.faqs = patch.faqs
      .map((f) => {
        const row = (f ?? {}) as Record<string, unknown>;
        const q = String(row.q ?? '').trim().slice(0, 200);
        const a = String(row.a ?? '').trim().slice(0, 800);
        return q && a ? { q, a } : null;
      })
      .filter((f): f is NonNullable<typeof f> => f !== null)
      .slice(0, MAX_LENGTHS.faqs);
  }

  if (Object.keys(editable).length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  }

  const updated = await getStore().updateClient({ id: clientId, ...editable });
  if (!updated) {
    return NextResponse.json({ error: 'Could not save' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, saved: Object.keys(editable) });
}
