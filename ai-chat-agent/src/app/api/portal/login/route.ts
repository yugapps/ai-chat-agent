import { NextResponse, type NextRequest } from 'next/server';
import {
  clearPortalAttempts,
  hashSecret,
  portalCookieName,
  portalCookieValue,
  portalLoginAllowed,
} from '@/lib/portal-auth';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  let body: { clientId?: string; password?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const { clientId, password } = body;
  if (!clientId || !password) {
    return NextResponse.json({ error: 'Enter your password' }, { status: 400 });
  }

  const rateKey = `login:${clientId}`;
  const allowed = await portalLoginAllowed(rateKey);
  if (!allowed.ok) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${allowed.retryInMinutes} minutes.` },
      { status: 429 },
    );
  }

  const client = await getStore().getClient(clientId);
  const valid =
    client?.portalEnabled &&
    client.portalHash &&
    (await hashSecret(password)) === client.portalHash;

  if (!valid) {
    // Slow down guessing without telling the visitor whether the client exists.
    await new Promise((r) => setTimeout(r, 350));
    return NextResponse.json({ error: 'That password did not match.' }, { status: 401 });
  }

  clearPortalAttempts(rateKey).catch(() => {
    /* a stale counter is not worth failing a valid sign-in over */
  });

  const response = NextResponse.json({ ok: true, clientId });
  response.cookies.set(portalCookieName(), await portalCookieValue(client!), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 14,
  });
  return response;
}
