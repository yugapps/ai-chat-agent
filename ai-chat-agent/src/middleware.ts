import { NextResponse, type NextRequest } from 'next/server';
import { PASSWORD_COOKIE, consolePassword, hashPassword } from '@/lib/console-auth';

/**
 * Small shared-password gate for the console.
 *
 * This is deliberately not enterprise auth. It exists so that deploying to a
 * public URL does not immediately expose every client's leads and transcripts.
 * Replace it with real user accounts (Clerk, Auth0, Supabase Auth) before you
 * onboard clients or add more than one person to the team.
 *
 * /api/chat is intentionally NOT protected: the widget calls it from the
 * client's own website and has no cookie. It is guarded separately by rate
 * limiting and the optional GIM_WIDGET_KEY.
 */

export async function middleware(request: NextRequest) {
  const password = consolePassword();

  // No password configured means the gate is intentionally off.
  if (!password) return NextResponse.next();

  const { pathname } = request.nextUrl;
  const expected = await hashPassword(password);

  // The client portal has its own per-client credentials and must not require
  // the admin password.
  if (pathname.startsWith('/c/') || pathname.startsWith('/api/portal/')) {
    return NextResponse.next();
  }

  if (pathname === '/console-login') {
    if (request.cookies.get(PASSWORD_COOKIE)?.value === expected) {
      return NextResponse.redirect(new URL('/', request.url));
    }
    return NextResponse.next();
  }

  if (request.cookies.get(PASSWORD_COOKIE)?.value === expected) {
    return NextResponse.next();
  }

  if (pathname === '/') {
    return NextResponse.redirect(new URL('/console-login', request.url));
  }

  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

export const config = {
  matcher: [
    /*
     * Protect everything except Next internals, the public widget endpoints,
     * the login form, and the client portal (which has its own credentials).
     * /api/chat must stay open because the widget calls it from the client's
     * website with no cookie. That also covers its GET, which returns the
     * client's name and opening message so the widget can render them.
     *
     * demo-client.html used to be exempt so the widget could be shown to a
     * prospect on a public URL. That never actually worked: the page reads
     * /api/clients to build itself, which is gated, so it rendered "Client not
     * found" in production. It is an agency tool reached from the console rather
     * than a client page, and exempting it would let anyone enumerate every
     * client's knowledge base by guessing slugs. Gated instead. The console link
     * still works because a same-origin fetch sends the console cookie.
     *
     * /chat is the public product page and /api/prospects takes its enquiries.
     * Both have to be reachable by strangers, which is the entire point of them.
     * The prospects endpoint carries its own defences: a honeypot field, a rate
     * limit per IP, and a length cap on every field.
     */
    '/((?!_next/static|_next/image|favicon.ico|api/chat|api/health|api/console-login|api/portal|api/prospects|api/forms|chat|console-login|c/|widget.js).*)',
  ],
};
