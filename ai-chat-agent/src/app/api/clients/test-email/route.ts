import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { sendLeadNotification } from '@/lib/email';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Console-only (behind the dashboard login): sends a sample lead email to a
 * client's notification address and reports Resend's exact result, so a bad
 * sender domain or address shows up instead of failing silently.
 *   POST /api/clients/test-email  { id }
 */
export async function POST(request: Request) {
  const { id } = (await request.json().catch(() => ({}))) as { id?: string };
  const client = id ? await getStore().getClient(id) : null;
  if (!client) return NextResponse.json({ error: 'Client not found.' }, { status: 404 });

  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: 'RESEND_API_KEY is not set on the server, so no emails are sent.' }, { status: 500 });
  }

  try {
    const to = await sendLeadNotification(
      {
        id: 'test',
        clientId: client.id,
        clientName: client.name,
        name: 'Test lead',
        phone: '555-0100',
        serviceNeeded: 'Test notification from the console',
        urgency: 'soon',
        notes: 'This is a test. No real lead was created.',
        source: 'form',
        transcript: [],
        status: 'new',
        createdAt: new Date().toISOString(),
      },
      client,
    );
    if (!to) return NextResponse.json({ error: 'No notification email is saved and LEADS_TO_EMAIL is not set.' }, { status: 400 });
    return NextResponse.json({ ok: true, to });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Send failed.' }, { status: 502 });
  }
}
