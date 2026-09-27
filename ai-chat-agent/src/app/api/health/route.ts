import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Lets a host (or you) confirm the deployment is actually serving traffic.
 * Deliberately does not require auth, so uptime checks work, but it reveals
 * nothing beyond mode and client count.
 */
export async function GET() {
  const startedAt = Date.now();
  const store = getStore();
  let clients = 0;

  try {
    clients = (await store.getClients()).length;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'storage unreachable' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      storage: store.mode,
      clients,
      uptimeSeconds: Math.round(process.uptime()),
      latencyMs: Date.now() - startedAt,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
