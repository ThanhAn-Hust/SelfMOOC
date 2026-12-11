import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { checkRateLimit, resetRateLimitStore } from '@/lib/rate-limit';

describe('sliding-window rate limiter', () => {
  beforeEach(() => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    resetRateLimitStore();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('allows requests up to the limit and blocks excess requests', async () => {
    const key = 'login:127.0.0.1';
    for (let i = 0; i < 5; i++) {
      const res = await checkRateLimit(key, 5, 60_000);
      expect(res.allowed).toBe(true);
      expect(res.remaining).toBe(4 - i);
    }

    const blocked = await checkRateLimit(key, 5, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it('resets the window after windowMs elapses', async () => {
    const key = 'otp:teacher:1';
    for (let i = 0; i < 3; i++) {
      await checkRateLimit(key, 3, 15_000);
    }
    expect((await checkRateLimit(key, 3, 15_000)).allowed).toBe(false);

    vi.advanceTimersByTime(15_001);
    const afterReset = await checkRateLimit(key, 3, 15_000);
    expect(afterReset.allowed).toBe(true);
    expect(afterReset.remaining).toBe(2);
  });
});
