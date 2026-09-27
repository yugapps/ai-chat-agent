import type { NextRequest } from 'next/server';
import { getStore } from '@/lib/store';
import type { ClientConfig } from './types';

/**
 * Per-client portal access.
 *
 * Each client gets their own password, hashed, and their own cookie. A client
 * who is signed in can only ever read their own leads, because every read goes
 * through a session that pins the clientId. Sharing the admin console password
 * would expose every client to every other client, which is exactly what this
 * avoids.
 */

const PORTAL_COOKIE = 'gim_portal';

export function portalCookieName(): string {
  return PORTAL_COOKIE;
}

export async function hashSecret(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const ADJECTIVES = [
  'amber','blue','calm','dry','east','fern','gold','hazel','iron','jade',
  'keen','lime','maple','north','oak','pine','quiet','rapid','silver','tall',
  'urban','vast','warm','xenon','young','zinc','brave','clear','deep','even',
];
const NOUNS = [
  'anchor','beam','cedar','drain','ember','flint','grove','hatch','inlet','joint',
  'kettle','ladder','mason','nozzle','oakum','pipe','quill','ramp','sill','tile',
  'union','valve','wedge','yoke','zinc','anchor','brick','crane','duct','eave',
];

/** Readable enough to dictate over the phone, random enough to matter. */
export function generatePortalPassword(): string {
  const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
  const n = Math.floor(1000 + Math.random() * 9000);
  return `${pick(ADJECTIVES)}-${pick(NOUNS)}-${n}`;
}

/**
 * Resolves the signed-in client for a request, or null.
 * The cookie stores the hash of the client password, so rotating the password
 * invalidates every existing session immediately.
 */
export async function getPortalSession(
  request: NextRequest,
  clientId: string,
): Promise<ClientConfig | null> {
  const presented = request.cookies.get(PORTAL_COOKIE)?.value;
  if (!presented) return null;

  const client = await getStore().getClient(clientId);
  if (!client || !client.portalEnabled || !client.portalHash) return null;

  const expected = await hashSecret(`${clientId}:${client.portalHash}`);
  if (presented !== expected) return null;

  return client;
}

export async function portalCookieValue(client: ClientConfig): Promise<string> {
  return hashSecret(`${client.id}:${client.portalHash}`);
}

/**
 * Rate limit failed portal sign-ins per client, so a stolen portal link cannot
 * be brute-forced from the outside.
 */
const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;

export function portalLoginAllowed(key: string): { ok: boolean; retryInMinutes: number } {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now > entry.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true, retryInMinutes: 0 };
  }
  entry.count += 1;
  if (entry.count > MAX_ATTEMPTS) {
    return { ok: false, retryInMinutes: Math.ceil((entry.resetAt - now) / 60000) };
  }
  return { ok: true, retryInMinutes: 0 };
}

export function clearPortalAttempts(key: string) {
  attempts.delete(key);
}
