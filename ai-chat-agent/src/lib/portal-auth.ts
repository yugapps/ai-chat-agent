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
 *
 * As with the chat rate limiter, an in-memory Map only throttles one instance
 * on serverless, so Upstash is used when configured.
 */
const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;

const hasRedis = Boolean(
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN,
);

type Decision = { ok: boolean; retryInMinutes: number };

export async function portalLoginAllowed(key: string): Promise<Decision> {
  if (hasRedis) {
    try {
      const url = process.env.UPSTASH_REDIS_REST_URL!;
      const token = process.env.UPSTASH_REDIS_REST_TOKEN!;
      const window = Math.ceil(WINDOW_MS / 1000);
      const res = await fetch(`${url}/pipeline`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify([
          ['INCR', `gim:login:${key}`],
          ['EXPIRE', `gim:login:${key}`, window, 'NX'],
        ]),
      });
      if (res.ok) {
        const payload = (await res.json()) as { result?: unknown };
        const count = Number(
          Array.isArray(payload.result) ? payload.result[1] : payload.result,
        );
        if (!Number.isFinite(count) || count <= MAX_ATTEMPTS) {
          return { ok: true, retryInMinutes: 0 };
        }
        return { ok: false, retryInMinutes: window / 60 };
      }
    } catch (err) {
      console.error('[portal-auth] redis failed, falling back to memory', err);
    }
  }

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

export async function clearPortalAttempts(key: string) {
  if (hasRedis) {
    try {
      const url = process.env.UPSTASH_REDIS_REST_URL!;
      const token = process.env.UPSTASH_REDIS_REST_TOKEN!;
      await fetch(`${url}/del/gim:login:${key}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return;
    } catch {
      /* fall through to the in-memory clear */
    }
  }
  attempts.delete(key);
}
