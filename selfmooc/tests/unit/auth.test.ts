import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { signToken, verifyToken, getJwtSecret } from '@/modules/auth/utils/auth.util';
import type { AuthUser } from '@/modules/auth/models/auth.model';

const sampleUser: AuthUser = {
  id: 42,
  email: 'teacher@selfmooc.edu',
  name: 'Co Giao A',
  role: 'teacher',
  avatar_url: null,
};

describe('auth.util cryptographic verification', () => {
  const originalSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = 'super-strong-test-secret-32-bytes-minimum!!';
  });

  afterEach(() => {
    process.env.JWT_SECRET = originalSecret;
  });

  it('throws when JWT_SECRET is missing or too short', () => {
    delete process.env.JWT_SECRET;
    expect(() => getJwtSecret()).toThrow(/JWT_SECRET/);
    process.env.JWT_SECRET = 'short';
    expect(() => getJwtSecret()).toThrow(/JWT_SECRET/);
  });

  it('signs and verifies a valid AuthUser token', async () => {
    const token = await signToken(sampleUser);
    const verified = await verifyToken(token);
    expect(verified).toMatchObject({
      id: 42,
      email: 'teacher@selfmooc.edu',
      name: 'Co Giao A',
      role: 'teacher',
    });
  });

  it('rejects a forged unsigned base64 token (regression for getUserFromToken bypass)', async () => {
    const fakeHeader = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const fakePayload = Buffer.from(JSON.stringify({ id: 1, role: 'teacher', name: 'Hacker' })).toString('base64url');
    const forged = `${fakeHeader}.${fakePayload}.forged_signature`;
    const verified = await verifyToken(forged);
    expect(verified).toBeNull();
  });

  it('rejects token signed with a different secret', async () => {
    const token = await signToken(sampleUser);
    process.env.JWT_SECRET = 'another-completely-different-secret-key-32!!';
    const verified = await verifyToken(token);
    expect(verified).toBeNull();
  });
});
