import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import PortalClient from '@/components/PortalClient';
import { getPortalSession, portalCookieName } from '@/lib/portal-auth';
import { getStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function PortalPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = await params;
  const store = getStore();
  const client = await store.getClient(clientId);

  if (!client) {
    return (
      <main className="portal-page">
        <div className="portal-card">
          <h1>Not found</h1>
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

  // Reconstruct a request-shaped object so the shared session helper can read
  // the cookie from a server component.
  const cookieStore = await cookies();
  const shim = {
    cookies: {
      get: (name: string) => (name === portalCookieName() ? cookieStore.get(name) : undefined),
    },
  } as unknown as Parameters<typeof getPortalSession>[0];

  const session = await getPortalSession(shim, clientId);

  if (!session) {
    return <PortalClient clientId={client.id} clientName={client.name} locked />;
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
      }}
      appUrl={process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}
    />
  );
}
