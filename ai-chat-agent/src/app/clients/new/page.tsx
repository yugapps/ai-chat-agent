import Link from 'next/link';
import ClientForm from '@/components/ClientForm';
import { getStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'New client - Good Influence AI' };

export default async function NewClientPage() {
  const store = getStore();
  const clients = await store.getClients();
  const agentCount = clients.length;

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            GI
          </span>
          <span>
            Good Influence <span style={{ color: 'var(--coral)' }}>AI</span>
          </span>
        </Link>

        <div>
          <p className="sidebar-label" style={{ marginBottom: '0.6rem' }}>
            Clients
          </p>
          <nav className="client-list">
            {clients.map((client) => (
              <Link key={client.id} className="client-item" href={`/?client=${client.id}`}>
                <strong>{client.name}</strong>
                <span>{client.active ? 'Agent live' : 'Agent offline'}</span>
              </Link>
            ))}
            <Link className="client-item client-item-new" href="/clients/new">
              <strong>+ New client</strong>
              <span>Set up an agent</span>
            </Link>
          </nav>
        </div>

        <div className="sidebar-footer">
          <p>
            Storage mode: <strong>{store.mode}</strong>
          </p>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h1>New client</h1>
            <p style={{ color: 'var(--ink-faint)', fontSize: '0.8rem', marginTop: '0.2rem' }}>
              About ten minutes. You will have a working agent and an install line at the end.
            </p>
          </div>
          <div className="topbar-actions">
            <span className="mode-note">{agentCount} existing</span>
          </div>
        </header>

        <div className="callout callout-info" style={{ marginTop: '1.5rem' }}>
          <strong>What you need before you start</strong>
          The business name, a phone number, the services they actually sell, and the areas they
          cover. Everything else is optional. If you do not know a price, leave the pricing note
          blank &mdash; the agent will tell people it needs a quote rather than making a number up,
          which is what you want.
        </div>

        <ClientForm />
      </main>
    </div>
  );
}
