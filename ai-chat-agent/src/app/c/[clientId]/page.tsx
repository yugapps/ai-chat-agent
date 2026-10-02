import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import PortalClient from '@/components/PortalClient';
import { getPortalSession, portalCookieName } from '@/lib/portal-auth';
import { getStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

/**
 * NEXT_PUBLIC_ values are inlined at build time, so a stale or missing one
 * silently hands clients a localhost install line. Deriving from the request
 * is always correct and survives a domain change with no rebuild.
 */
async function resolvePortalAppUrl(): Promise<string> {
  const configured = process.env.APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, '');
  try {
    const h = await headers();
    const host = h.get('x-forwarded-host') ?? h.get('host');
    if (host) {
      const proto =
        h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
      return `${proto}://${host}`;
    }
  } catch {
    /* headers unavailable, fall through */
  }
  return 'http://localhost:3000';
}

export default async function PortalPage({
  params,
  searchParams,
}: {
  params: Promise<{ clientId: string }>;
  searchParams: Promise<{ token?: string; sent?: string; expired?: string }>;
}) {
  const { clientId } = await params;
  const { token, sent, expired } = await searchParams;
  const store = getStore();
  const client = await store.getClient(clientId);

  if (!client) {
    return (
      <main className="portal-page">
        <div className="portal-card">
          <h1>Link not found</h1>
          <p>There is no client with that address. Check the link you were sent.</p>
        </div>
      </main>
    );
  }

  if (!client.portalEnabled) {
    return (
      <main className="portal-page">
        <div className="portal-card">
          <h1>Access not set up yet</h1>
          <p>
            Your website assistant is running, but a sign-in has not been created for this
            account yet. Ask the person who set it up to send you access.
          </p>
        </div>
      </main>
    );
  }

  /*
   * A page render cannot set a cookie, so redemption happens in a route
   * handler. Hand the token over and let that route do the work, then it
   * redirects back to a clean URL so the token does not linger in history.
   */
  if (token) {
    // Relative redirect: the browser resolves it against the current origin,
    // so this stays correct on every domain without a build-time variable.
    redirect(`/api/portal/redeem?token=${encodeURIComponent(token)}&clientId=${clientId}`);
  }

  const cookieStore = await cookies();
  const shim = {
    cookies: {
      get: (name: string) => (name === portalCookieName() ? cookieStore.get(name) : undefined),
    },
  } as unknown as Parameters<typeof getPortalSession>[0];

  const session = await getPortalSession(shim, clientId);

  if (!session) {
    return (
      <PortalClient
        clientId={client.id}
        clientName={client.name}
        locked
        justSent={sent === '1'}
        linkExpired={expired === '1'}
        emailKnown={Boolean(client.email)}
      />
    );
  }

  const leads = await store.getLeads(clientId);

  return (
    <PortalClient
      clientId={client.id}
      clientName={client.name}
      locked={false}
      leads={leads}
      knowledge={{
        tagline: client.tagline,
        greeting: client.greeting,
        phone: client.phone,
        hours: client.hours,
        serviceArea: client.serviceArea,
        services: client.services,
        faqs: client.faqs,
        policies: client.policies ?? {},
        tone: client.tone,
      }}
      appUrl={await resolvePortalAppUrl()}
    />
  );
}
