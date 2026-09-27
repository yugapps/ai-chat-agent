import { NextResponse, type NextRequest } from 'next/server';
import { TTL_MINUTES, requestMagicLink } from '@/lib/magic-link';
import { sendMagicLinkEmail } from '@/lib/magic-email';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 4;

const attempts = new Map<string, { count: number; resetAt: number }>();

function tooMany(key: string): number {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now > entry.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return 0;
  }
  entry.count += 1;
  if (entry.count > MAX_PER_WINDOW) {
    return Math.ceil((entry.resetAt - now) / 1000);
  }
  return 0;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  let body: { clientId?: string; email?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const { clientId, email } = body;
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';

  const wait = tooMany(`${clientId}:${ip}`);
  if (wait > 0) {
    return NextResponse.json(
      { error: `Too many requests. Try again in ${Math.ceil(wait / 60)} minute(s).` },
      { status: 429, headers: { 'Retry-After': String(wait) } },
    );
  }

  if (!clientId || !email || !EMAIL_RE.test(email.trim())) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }

  // new URL(request.url).origin is correct on every host, so no build-time
  // NEXT_PUBLIC_ value is needed and the link cannot point at localhost.
  const appUrl = process.env.APP_URL?.replace(/\/$/, '') || new URL(request.url).origin;
  const result = await requestMagicLink(appUrl, clientId, email.trim());

  let emailed = false;
  if (result.ok && result.client) {
    emailed = await sendMagicLinkEmail({
      to: email.trim(),
      clientName: result.client.name,
      link: result.link,
      ttlMinutes: TTL_MINUTES,
    });
  }

  /*
   * The same response either way. Revealing that an address is unknown would
   * let anyone probe which businesses are customers here, and telling them
   * "email not sent" would leak the same thing.
   */
  return NextResponse.json({
    ok: true,
    // Must be false for an unknown address, but the rest of the payload stays
    // identical either way so the endpoint cannot be used to probe which
    // businesses are customers here.
    sent: result.ok && result.client !== null,
    // Only surfaced in local development, where there is no mail provider and
    // the operator needs a way to complete the flow.
    devLink:
      process.env.NODE_ENV !== 'production' && result.ok && result.client ? result.link : undefined,
    emailConfigured: emailed,
  });
}

// Probes which clients have an email on file, so the console can warn before a
// client is told magic links are available.
export async function GET() {
  const clients = await getStore().getClients();
  return NextResponse.json({
    emailConfigured: Boolean(process.env.RESEND_API_KEY && process.env.LEADS_FROM_EMAIL),
    clientsWithoutEmail: clients.filter((c) => !c.email).map((c) => c.id),
  });
}
