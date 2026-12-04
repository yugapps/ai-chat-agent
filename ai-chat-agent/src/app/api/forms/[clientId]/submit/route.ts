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
 * Accepts both JSON (from JavaScript/fetch) and form-encoded data
 * (from standard HTML <form> submissions).
 *
 * If the JSON body has a nested "data" object (some site builders send
 * booking details that way), its fields are promoted to the top level so
 * phone, email, address, etc. are captured correctly.
 *
 * POST https://<app>/api/forms/<clientId>/submit
 */

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Max-Age': '86400',
};

const STANDARD_FIELDS = ['name', 'fullName', 'phone', 'email', 'message', 'website', 'data'];

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

function flattenJsonBody(raw: Record<string, unknown>): Record<string, string> {
  const result: Record<string, string> = {};

  // If there's a nested "data" object, promote its fields to the top level.
  const data = raw.data;
  const source = data && typeof data === 'object' && !Array.isArray(data)
    ? (data as Record<string, unknown>)
    : raw;

  for (const [key, value] of Object.entries(source)) {
    result[key] = value == null ? '' : String(value);
  }

  // Also include any top-level fields that aren't inside "data".
  for (const [key, value] of Object.entries(raw)) {
    if (key !== 'data' && !(key in result)) {
      result[key] = value == null ? '' : String(value);
    }
  }

  return result;
}

async function parseBody(request: Request): Promise<Record<string, string>> {
  const contentType = request.headers.get('content-type') ?? '';

  if (contentType.includes('application/json')) {
    const body = (await request.json()) as Record<string, unknown>;
    return flattenJsonBody(body);
  }

  // Form-encoded (standard HTML form submission)
  const formData = await request.formData();
  const result: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    const str = String(value);
    // If a field value looks like a JSON object, parse it and merge its fields.
    // Some site builders nest all booking details inside a single "data" field
    // as a JSON string, e.g. data={ "Reference": "...", "Service": "..." }.
    if (str.startsWith('{') && str.length > 2) {
      try {
        const parsed = JSON.parse(str);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          for (const [pk, pv] of Object.entries(parsed)) {
            result[pk] = pv == null ? '' : String(pv);
          }
          continue;
        }
      } catch {
        // Not valid JSON, keep the raw string.
      }
    }
    result[key] = str;
  }
  return result;
}

export async function POST(request: Request, { params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;

  let body: Record<string, string>;
  try {
    body = await parseBody(request);
  } catch {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400, headers: CORS_HEADERS });
  }

  // Honeypot: if the hidden website field is filled, it's a bot. Silently accept.
  if (body.website && body.website.trim().length > 0) {
    return NextResponse.json({ ok: true }, { headers: CORS_HEADERS });
  }

  // Accept either "name" or "fullName" as the visitor's name.
  const name = (body.name ?? body.fullName ?? '').trim();
  const phone = body.phone?.trim() || undefined;
  const email = body.email?.trim() || undefined;
  const message = body.message?.trim() ?? '';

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

  // Duplicate check: same name + phone submitted within the last 60 minutes
  const sixtyMinutesAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const existingLeads = await store.getLeads(clientId);
  const isDuplicate = existingLeads.some((l) => {
    if (l.name !== name || l.phone !== phone) return false;
    return new Date(l.createdAt) > new Date(sixtyMinutesAgo);
  });
  if (isDuplicate) {
    return NextResponse.json(
      { error: 'Duplicate submission. This lead was already recorded recently.' },
      { status: 409, headers: CORS_HEADERS },
    );
  }

  // Gather all non-standard fields into notes so nothing is lost.
  const extraFields = Object.entries(body)
    .filter(([key]) => !STANDARD_FIELDS.includes(key))
    .filter(([, value]) => value !== undefined && value !== null && value.trim() !== '')
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n');

  const notesParts: string[] = [];
  if (message) notesParts.push(`Message: ${message}`);
  if (extraFields) notesParts.push(`Additional details:\n${extraFields}`);
  const notes = notesParts.join('\n\n') || undefined;

  const lead: Lead = {
    id: `lead_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    clientId: client.id,
    clientName: client.name,
    name,
    phone,
    email,
    serviceNeeded: message || 'Website form submission',
    urgency: 'soon',
    notes,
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
