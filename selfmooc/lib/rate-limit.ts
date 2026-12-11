export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

const memoryStore = new Map<string, number[]>();

export function resetRateLimitStore(): void {
  memoryStore.clear();
}

async function checkUpstashSlidingWindow(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  const now = Date.now();
  const windowStart = now - windowMs;
  const member = `${now}-${Math.random().toString(36).slice(2, 10)}`;
  const redisKey = `ratelimit:${key}`;

  try {
    const pipelineRes = await fetch(`${url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['ZREMRANGEBYSCORE', redisKey, 0, windowStart],
        ['ZCARD', redisKey],
        ['ZADD', redisKey, now, member],
        ['PEXPIRE', redisKey, windowMs],
      ]),
      cache: 'no-store',
    });

    if (!pipelineRes.ok) return null;
    const results = (await pipelineRes.json()) as Array<{ result?: number }>;
    const currentCount = Number(results?.[1]?.result ?? 0);
    const allowed = currentCount < limit;
    const remaining = Math.max(0, limit - currentCount - (allowed ? 1 : 0));

    return {
      allowed,
      remaining,
      resetAt: now + windowMs,
    };
  } catch {
    return null;
  }
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const upstashResult = await checkUpstashSlidingWindow(key, limit, windowMs);
  if (upstashResult) return upstashResult;

  const now = Date.now();
  const windowStart = now - windowMs;
  const timestamps = (memoryStore.get(key) ?? []).filter((ts) => ts > windowStart);

  if (timestamps.length >= limit) {
    memoryStore.set(key, timestamps);
    return {
      allowed: false,
      remaining: 0,
      resetAt: timestamps[0] + windowMs,
    };
  }

  timestamps.push(now);
  memoryStore.set(key, timestamps);

  return {
    allowed: true,
    remaining: Math.max(0, limit - timestamps.length),
    resetAt: now + windowMs,
  };
}
