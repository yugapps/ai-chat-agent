import { NextResponse, type NextRequest } from 'next/server';
import { getPortalSession } from '@/lib/portal-auth';
import { getStore } from '@/lib/store';
import type { Lead } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Portal-scoped lead export. The clientId comes from the session-pinned
 * request, and the server re-checks it against the cookie, so a client cannot
 * read another client's leads by editing the query string.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const clientId = url.searchParams.get('clientId') ?? '';
  if (!clientId) {
    return NextResponse.json({ error: 'clientId is required' }, { status: 400 });
  }

  const session = await getPortalSession(request, clientId);
  if (!session) {
    /*
     * This endpoint is normally reached by clicking a button. If the session
     * died, sending the visitor to the raw {"error":"Unauthorized"} body looks
     * like a broken site, so send them to sign in instead. API callers still
     * get a 401 because they send Accept: application/json.
     */
    const wantsJson = request.headers.get('accept')?.includes('application/json');
    if (wantsJson) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.redirect(new URL(`/c/${clientId}`, request.url));
  }

  const leads = await getStore().getLeads(session.id);

  const headers = [
    'created_at', 'name', 'phone', 'email', 'service_needed', 'urgency', 'status', 'notes',
  ];
  const escape = (value: string) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const rows = leads.map((lead: Lead) =>
    [
      lead.createdAt,
      lead.name,
      lead.phone ?? '',
      lead.email ?? '',
      lead.serviceNeeded,
      lead.urgency,
      lead.status,
      lead.notes ?? '',
    ]
      .map(escape)
      .join(','),
  );

  return new NextResponse([headers.join(','), ...rows].join('\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${session.id}-leads-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
