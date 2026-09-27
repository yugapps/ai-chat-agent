import { NextResponse, type NextRequest } from 'next/server';
import { verifyMagicLink } from '@/lib/magic-link';
import { portalCookieName, portalCookieValue } from '@/lib/portal-auth';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Exchanges a one-time emailed token for a real session cookie.
 *
 * This has to be a route handler rather than a page, because a page render
 * cannot set cookies. Consuming the token is a single atomic update, so a link
 * cannot be redeemed twice even if someone double-clicks.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const token = url.searchParams.get('token') ?? '';
  const clientId = url.searchParams.get('clientId') ?? '';

  const backTo = (query: string) =>
    new URL(`/c/${encodeURIComponent(clientId)}${query}`, url.origin);

  if (!token || !clientId) {
    return NextResponse.redirect(backTo('?expired=1'));
  }

  const client = await verifyMagicLink(token);

  if (!client) {
    return NextResponse.redirect(backTo('?expired=1'));
  }

  // Guard against a token issued for one client being replayed against another
  // client's URL.
  if (client.id !== clientId) {
    return NextResponse.redirect(backTo('?expired=1'));
  }

  if (!(await getStore().getClient(clientId))) {
    return NextResponse.redirect(backTo('?expired=1'));
  }

  const response = NextResponse.redirect(new URL(`/c/${clientId}`, url.origin));
  response.cookies.set(portalCookieName(), await portalCookieValue(client), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 14,
  });
  return response;
}
