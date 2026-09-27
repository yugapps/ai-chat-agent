import { NextResponse } from 'next/server';
import { generatePortalPassword, hashSecret } from '@/lib/portal-auth';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Admin-only. Issues or revokes a client portal password.
 * The plaintext is returned exactly once and never stored, so it has to be
 * delivered to the client at the moment it is generated.
 */
export async function POST(request: Request) {
  let body: { id?: string; action?: 'grant' | 'revoke' };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  if (!body.id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }

  const store = getStore();
  const client = await store.getClient(body.id);
  if (!client) {
    return NextResponse.json({ error: 'Unknown client' }, { status: 404 });
  }

  if (body.action === 'revoke') {
    await store.setPortalAccess(body.id, null, false);
    return NextResponse.json({ ok: true, clientId: body.id, enabled: false });
  }

  const password = generatePortalPassword();
  const hash = await hashSecret(password);
  await store.setPortalAccess(body.id, hash, true);

  return NextResponse.json({
    ok: true,
    clientId: body.id,
    enabled: true,
    // Shown once. Store it in your password manager or send it now.
    password,
  });
}
