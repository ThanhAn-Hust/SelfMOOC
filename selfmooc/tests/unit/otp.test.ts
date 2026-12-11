import { describe, it, expect, beforeEach } from 'vitest';
import { generateOtpCode, signOtpToken, verifyOtpToken } from '@/modules/auth/services/otp.service';

describe('otp.service', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = 'super-strong-test-secret-32-bytes-minimum!!';
  });

  it('generates 6-digit numeric OTP codes', () => {
    const code = generateOtpCode();
    expect(code).toMatch(/^\d{6}$/);
  });

  it('verifies matching OTP for the exact userId and role, and rejects wrong code/user', async () => {
    const code = generateOtpCode();
    const token = await signOtpToken(7, 'teacher', code);

    expect(token).not.toContain(code);
    expect(await verifyOtpToken(token, 7, 'teacher', code)).toBe(true);
    expect(await verifyOtpToken(token, 7, 'teacher', '000000')).toBe(false);
    expect(await verifyOtpToken(token, 8, 'teacher', code)).toBe(false);
    expect(await verifyOtpToken(token, 7, 'parent', code)).toBe(false);
  });
});
