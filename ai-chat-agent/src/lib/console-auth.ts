/**
 * Shared by the Edge middleware and the login route, so it must avoid Node-only
 * APIs. Web Crypto is available in both runtimes.
 */
export const PASSWORD_COOKIE = 'gim_console';

export function consolePassword(): string | undefined {
  const value = process.env.DASHBOARD_PASSWORD?.trim();
  return value ? value : undefined;
}

export async function hashPassword(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function passwordMatches(candidate: string): Promise<boolean> {
  const expected = consolePassword();
  if (!expected) return true;
  if (!candidate) return false;
  return (await hashPassword(candidate)) === (await hashPassword(expected));
}
