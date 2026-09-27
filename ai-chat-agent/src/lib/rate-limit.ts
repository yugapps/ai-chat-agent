type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 12;

/**
 * Serverless platforms (Vercel, Lambda) spin up many short-lived instances and
 * recycle them, so an in-memory Map only ever throttles whichever single
 * instance happens to be warm. A caller can simply retry until it lands on a
 * fresh instance. Upstash keeps the count shared across all of them.
 *
 * If the Upstash env vars are missing the Map is used instead, which is fine
 * for local development and single-instance hosting.
 */
const hasRedis = Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);

function clientKey(ip: string, clientId: string) {
  return `${clientId}:${ip}`;
}

async function redisLimit(key: string): Promise<{ ok: boolean; retryInSeconds: number }> {
  const url = process.env.UPSTASH_REDIS_REST_URL!;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN!;
  const window = Math.ceil(WINDOW_MS / 1000);

  // INCR then EXPIRE only on the first hit, so the TTL is not refreshed by
  // every request and a burst cannot hold the window open forever.
  const incr = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify([['INCR', `gim:rl:${key}`], ['EXPIRE', `gim:rl:${key}`, window, 'NX']]),
  });
  if (!incr.ok) return { ok: true, retryInSeconds: 0 };

  const result = (await incr.json()) as { result?: unknown };
  const count = Number(Array.isArray(result.result) ? result.result[1] : result.result);
  if (!Number.isFinite(count) || count <= MAX_PER_WINDOW) {
    return { ok: true, retryInSeconds: 0 };
  }
  return { ok: false, retryInSeconds: window };
}

function memoryLimit(key: string): { ok: boolean; retryInSeconds: number } {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true, retryInSeconds: 0 };
  }

  if (bucket.count >= MAX_PER_WINDOW) {
    return { ok: false, retryInSeconds: Math.ceil((bucket.resetAt - now) / 1000) };
  }

  bucket.count += 1;
  return { ok: true, retryInSeconds: 0 };
}

export async function rateLimit(key: string): Promise<{ ok: boolean; retryInSeconds: number }> {
  if (hasRedis) {
    try {
      return await redisLimit(key);
    } catch (err) {
      // Never let the limiter being unavailable take the agent down.
      console.error('[rate-limit] redis failed, falling back to memory', err);
    }
  }
  return memoryLimit(key);
}

// Keep the map from growing without bound during local development.
if (!hasRedis) {
  setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets) {
      if (now > bucket.resetAt) buckets.delete(key);
    }
  }, WINDOW_MS).unref?.();
}

export { clientKey };
