import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import type { ClientTheme } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Max-Age': '86400',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function PATCH(request: Request) {
  let body: { id?: string; theme?: ClientTheme };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400, headers: CORS_HEADERS });
  }

  if (!body.id || !body.theme) {
    return NextResponse.json({ error: 'id and theme are required' }, { status: 400, headers: CORS_HEADERS });
  }

  try {
    const store = getStore();
    const client = await store.getClient(body.id);
    if (!client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404, headers: CORS_HEADERS });
    }

    const updated = await store.updateClient({ id: body.id, theme: body.theme });
    return NextResponse.json({ client: updated }, { headers: CORS_HEADERS });
  } catch (err) {
    console.error('[clients/theme] update failed', err);
    return NextResponse.json({ error: 'Could not save theme' }, { status: 500, headers: CORS_HEADERS });
  }
}
