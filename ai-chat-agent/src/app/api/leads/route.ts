import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import type { Lead, LeadStatus } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const STATUSES: LeadStatus[] = ['new', 'contacted', 'won', 'lost'];

export async function GET(request: Request) {
  const url = new URL(request.url);
  const clientId = url.searchParams.get('clientId') ?? undefined;
  const format = url.searchParams.get('format');

  const leads = await getStore().getLeads(clientId);

  if (format === 'csv') {
    return csvResponse(leads);
  }

  return NextResponse.json({ leads, count: leads.length });
}

export async function PATCH(request: Request) {
  let body: { id?: string; status?: LeadStatus };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body.id || !body.status || !STATUSES.includes(body.status)) {
    return NextResponse.json({ error: 'id and a valid status are required' }, { status: 400 });
  }

  const store = getStore();

  if (store.mode === 'supabase') {
    const { createClient } = await import('@supabase/supabase-js');
    const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false },
    });
    const { error } = await supabase.from('leads').update({ status: body.status }).eq('id', body.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  } else {
    // Demo mode has no mutation endpoint, so surface it honestly rather than
    // pretending a status change persisted.
    return NextResponse.json(
      { error: 'Status changes need Supabase configured. See README.' },
      { status: 501 },
    );
  }

  return NextResponse.json({ ok: true });
}

function csvResponse(leads: Lead[]) {
  const headers = [
    'created_at',
    'client',
    'name',
    'phone',
    'email',
    'service_needed',
    'urgency',
    'status',
    'notes',
  ];

  const escape = (value: string) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const rows = leads.map((lead) =>
    [
      lead.createdAt,
      lead.clientName,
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
      'Content-Disposition': `attachment; filename="leads-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
