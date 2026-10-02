import { NextResponse, type NextRequest } from 'next/server';
import { sanitiseKnowledgePatch } from '@/lib/knowledge';
import { getPortalSession } from '@/lib/portal-auth';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Lets a client edit the knowledge base that drives their own agent. This is
 * the difference between a product you maintain for them and one they keep
 * paying for.
 */
export async function PATCH(request: NextRequest) {
  let body: { clientId?: string; patch?: Record<string, unknown> };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const { clientId, patch } = body;
  if (!clientId || !patch) {
    return NextResponse.json({ error: 'clientId and patch are required' }, { status: 400 });
  }

  const session = await getPortalSession(request, clientId);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  /*
   * Only knowledge fields are editable here. Identity, status, and portal
   * credentials are not in the patch shape at all, so they are unreachable.
   * The same sanitiser the console uses keeps the two from diverging: a client
   * and the agency cannot end up with different rules about field limits.
   */
  const editable = sanitiseKnowledgePatch(patch);

  if (Object.keys(editable).length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  }

  const updated = await getStore().updateClient({ id: clientId, ...editable });
  if (!updated) {
    return NextResponse.json({ error: 'Could not save' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, saved: Object.keys(editable) });
}
