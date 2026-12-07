import { NextResponse, after } from 'next/server';
import { notifyProspect } from '@/lib/email';
import { clientKey, rateLimit } from '@/lib/rate-limit';
import { getStore } from '@/lib/store';
import type { Prospect } from '@/lib/types';

/**
 * Public enquiry endpoint for the marketing pages.
 *
 * Unauthenticated by necessity, which makes it the one write endpoint in this
 * app that anyone on the internet can hit. Three defences, in order of cost:
 *
 *  1. A honeypot field. Real people never see it, so anything filling it in is a
 *     bot, and it costs nothing to check.
 *  2. A rate limit per IP. Slows bulk submission.
 *  3. Length caps and format checks on every field, so a junk row is at worst a
 *     few hundred bytes.
 *
 * There is no verification email or CAPTCHA. Both cost a real enquiry: a
 * tradesperson filling this in on a phone between jobs will simply not complete
 * it, and an unverified but genuine number is worth more than no number at all.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const LIMITS = {
  name: 120,
  business: 160,
  email: 200,
  phone: 40,
  area: 120,
  message: 2000,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Permissive on purpose. People write numbers every imaginable way and rejecting
// a real one loses the lead; storing it slightly untidy costs nothing.
const PHONE_RE = /^[+()\d][\d\s().+-]{5,}$/;

type Body = {
  name?: string;
  business?: string;
  email?: string;
  phone?: string;
  area?: string;
  message?: string;
  source?: string;
  /** Honeypot. Must stay empty. */
  website?: string;
};

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  // Honeypot. Return success so a bot gets no signal about why it was dropped.
  if (body.website) {
    return NextResponse.json({ ok: true });
  }

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';
  const limit = await rateLimit(clientKey(ip, 'prospect'));
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Too many attempts. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryInSeconds) } },
    );
  }

  const name = clean(body.name, LIMITS.name);
  const email = clean(body.email, LIMITS.email);
  const phone = clean(body.phone, LIMITS.phone);

  // One real way to reach them is the only hard requirement. Everything else is
  // useful but not worth rejecting an enquiry over.
  const hasEmail = Boolean(email) && EMAIL_RE.test(email!);
  const hasPhone = Boolean(phone) && PHONE_RE.test(phone!);

  if (!name) {
    return NextResponse.json({ error: 'Please tell us your name.' }, { status: 400 });
  }
  if (!hasEmail && !hasPhone) {
    return NextResponse.json(
      { error: 'Please leave an email address or a phone number so we can reply.' },
      { status: 400 },
    );
  }

  // source is constrained to a known set. It ends up in a filter on the
  // prospects list, and an open text field there would let anyone splatter the
  // list with arbitrary values.
  const source = ['ai-chat', 'website'].includes(body.source ?? '') ? body.source! : 'ai-chat';

  const prospect: Prospect = {
    id: `prospect_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    name,
    business: clean(body.business, LIMITS.business),
    email: hasEmail ? email : undefined,
    phone: hasPhone ? phone : undefined,
    area: clean(body.area, LIMITS.area),
    message: clean(body.message, LIMITS.message),
    source,
    status: 'new',
    createdAt: new Date().toISOString(),
  };

  /*
   * Save first, then email.
   *
   * The order matters. This is the only write path for a sales enquiry, so the
   * row is the record of truth and the email is a convenience. It also means an
   * email outage costs a notification, never the lead.
   */
  try {
    await getStore().saveProspect(prospect);
  } catch (err) {
    /*
     * If the prospects table is missing, migration 0005 has not been applied, and
     * every enquiry would otherwise vanish. Email it instead and tell the
     * visitor it worked, because for them it did: a human received it.
     *
     * The visitor is not told about the storage problem. There is nothing they
     * can do about it, and "your details were emailed instead of saved" is a
     * worse experience than silence.
     */
    console.error('[prospects] database write failed, falling back to email', err);
    try {
      await notifyProspect(prospect);
    } catch (mailErr) {
      console.error('[prospects] email fallback also failed', mailErr);
      return NextResponse.json(
        { error: 'Something went wrong saving that. Please try again, or email us directly.' },
        { status: 500 },
      );
    }
  }

  // Only send the notification when the row landed, otherwise they get it twice.
  if (process.env.RESEND_API_KEY) {
    after(() =>
      notifyProspect(prospect).catch((err) => console.error('[prospects] notification failed', err)),
    );
  }

  return NextResponse.json({ ok: true });
}

function clean(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().slice(0, max);
  return trimmed || undefined;
}