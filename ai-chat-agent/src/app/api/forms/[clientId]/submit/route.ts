import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { sendLeadNotification } from '@/lib/email';
import { clientKey, rateLimit } from '@/lib/rate-limit';
import type { Lead } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Public form endpoint. One per client.
 *
 * Any website can POST to:
 *   POST https://<app>/api/forms/<clientId>/submit
 *   Content-Type: application/json
 *   { "name": "...", "phone": "...", "email": "...", "message": "..." }
 *
 * The submission is saved as a lead with source = 'form' and appears in the
 * client's dashboard alongside AI-chat leads.
 */

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Max-Age': '86400',
};

type FormBody = {
  name?: string;
  phone?: string;
  email?: string;
  message?: string;
  /** Honeypot. Must be empty for a real submission. */
  website?: string;
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: Request, { params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;

  let body: FormBody;
  try {
    body = (await request.json()) as FormBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400, headers: CORS_HEADERS });
  }

  // Honeypot: if the hidden website field is filled, it's a bot. Silently accept.
  if (body.website && String(body.website).trim().length > 0) {
    return NextResponse.json({ ok: true }, { headers: CORS_HEADERS });
  }

  const name = String(body.name ?? '').trim();
  const phone = String(body.phone ?? '').trim() || undefined;
  const email = String(body.email ?? '').trim() || undefined;
  const message = String(body.message ?? '').trim();

  if (!name) {
    return NextResponse.json(
      { error: 'name is required' },
      { status: 400, headers: CORS_HEADERS },
    );
  }

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';
  const limit = await rateLimit(clientKey(ip, `form:${clientId}`));
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Too many submissions. Please try again shortly.' },
      { status: 429, headers: { ...CORS_HEADERS, 'Retry-After': String(limit.retryInSeconds) } },
    );
  }

  const store = getStore();
  const client = await store.getClient(clientId);

  if (!client) {
    return NextResponse.json({ error: 'Unknown client' }, { status: 404, headers: CORS_HEADERS });
  }
  if (!client.active) {
    return NextResponse.json(
      { error: 'This client is currently offline.' },
      { status: 503, headers: CORS_HEADERS },
    );
  }

  const lead: Lead = {
    id: `lead_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    clientId: client.id,
    clientName: client.name,
    name,
    phone,
    email,
    serviceNeeded: message || 'Website form submission',
    urgency: 'soon',
    notes: message ? undefined : 'Submitted via public form endpoint (no message).',
    source: 'form',
    transcript: [],
    status: 'new',
    createdAt: new Date().toISOString(),
  };

  try {
    await store.saveLead(lead);
  } catch (err) {
    console.error('[forms] saveLead failed', err);
    return NextResponse.json(
      { error: 'Could not save submission.' },
      { status: 500, headers: CORS_HEADERS },
    );
  }

  // Best-effort email notification. Never break the visitor flow.
  sendLeadNotification(lead, client).catch((err) =>
    console.error('[forms] lead email failed', err),
  );

  return NextResponse.json(
    { ok: true, id: lead.id },
    { headers: CORS_HEADERS },
  );
}
