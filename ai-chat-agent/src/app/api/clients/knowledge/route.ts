import { NextResponse } from 'next/server';
import { sanitiseKnowledgePatch } from '@/lib/knowledge';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Agency-side knowledge-base edit for any client.
 *
 * This is the counterpart to /api/portal/knowledge. The portal lets a client
 * change their own copy; this lets you change it for them without sending them
 * a sign-in link, which is what you want when a client phones to say "we moved,
 * update the address" or when you spot a wrong price.
 *
 * Auth: this sits under /api/clients, so the console-password middleware
 * already guards it. Same trust level as creating or deleting a client.
 */
export async function PATCH(request: Request) {
  let body: { id?: string; patch?: Record<string, unknown> };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { id, patch } = body;
  if (!id || !patch) {
    return NextResponse.json({ error: 'id and patch are required' }, { status: 400 });
  }

  const store = getStore();
  const client = await store.getClient(id);
  if (!client) {
    return NextResponse.json({ error: 'That client no longer exists' }, { status: 404 });
  }

  const editable = sanitiseKnowledgePatch(patch);
  if (Object.keys(editable).length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  }

  const updated = await store.updateClient({ id, ...editable });
  if (!updated) {
    return NextResponse.json({ error: 'Could not save' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, saved: Object.keys(editable) });
}