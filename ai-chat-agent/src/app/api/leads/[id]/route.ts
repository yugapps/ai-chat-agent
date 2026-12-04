import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Delete a single lead by id.
 *   DELETE /api/leads/<leadId>
 */

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (!id) {
    return NextResponse.json({ error: 'Lead id is required' }, { status: 400 });
  }

  const store = getStore();

  // There is no deleteLead on the Store interface, so remove it directly based
  // on the storage mode. This is an admin action for cleanup only.
  const mode = store.mode;

  if (mode === 'supabase') {
    const { createClient } = await import('@supabase/supabase-js');
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } },
    );
    const { error } = await supabase.from('leads').delete().eq('id', id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  // Demo mode: rewrite the leads file without this id.
  const { promises: fs } = await import('node:fs');
  const path = await import('node:path');
  const LEADS_FILE = path.join(process.cwd(), '.data', 'leads.json');

  try {
    const raw = await fs.readFile(LEADS_FILE, 'utf8');
    const leads: Array<{ id: string }> = JSON.parse(raw);
    const next = leads.filter((l) => l.id !== id);
    await fs.writeFile(LEADS_FILE, JSON.stringify(next, null, 2), 'utf8');
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Could not delete lead.' }, { status: 500 });
  }
}
