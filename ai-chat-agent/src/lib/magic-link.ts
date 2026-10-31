import { randomBytes, createHash } from 'node:crypto';
import { getStore } from './store';
import type { ClientConfig, PortalToken } from './types';

/**
 * Passwordless sign-in for the client portal.
 *
 * The client types their email, we email a link, they click it. The point is
 * that a local business owner does not have to remember or reset a password,
 * because every reset is a support call for us.
 *
 * Only the SHA-256 of the token is stored, exactly like the password hash, so a
 * database leak cannot be turned into working sign-in links.
 */

const TTL_MINUTES = 15;

function hash(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export type RequestResult =
  | { ok: true; client: ClientConfig; link: string }
  | { ok: true; client: null } // unknown email, still reported as success
  | { ok: false; error: string; retryInSeconds?: number };

export async function requestMagicLink(
  appUrl: string,
  clientId: string,
  email: string,
): Promise<RequestResult> {
  const store = getStore();
  const client = await store.getClient(clientId);

  // Never reveal that an address is unknown. A different response would let
  // anyone test whether a business is a customer here.
  if (!client || !client.active || !client.email) {
    return { ok: true, client: null };
  }

  if (client.email.trim().toLowerCase() !== email.trim().toLowerCase()) {
    return { ok: true, client: null };
  }

  const raw = randomBytes(32).toString('base64url');
  const now = new Date();
  const token: PortalToken = {
    id: hash(raw),
    clientId: client.id,
    email: client.email,
    expiresAt: new Date(now.getTime() + TTL_MINUTES * 60_000).toISOString(),
    createdAt: now.toISOString(),
  };

  await store.savePortalToken(token);

  const link = `${appUrl}/c/${client.id}?token=${raw}`;
  return { ok: true, client, link };
}

/**
 * Exchanges a token for a session. Returns the client on success, null if the
 * token is unknown, already used, or expired.
 */
export async function verifyMagicLink(rawToken: string): Promise<ClientConfig | null> {
  if (!rawToken || rawToken.length < 20) return null;

  const store = getStore();
  const consumed = await store.consumePortalToken(hash(rawToken));
  if (!consumed) return null;

  const client = await store.getClient(consumed.clientId);
  if (!client || !client.active) return null;
  return client;
}

export { TTL_MINUTES };
