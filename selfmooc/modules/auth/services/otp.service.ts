import { randomInt, createHash, timingSafeEqual } from 'crypto';
import { SignJWT, jwtVerify } from 'jose';
import { getJwtSecret } from '../utils/auth.util';
import type { UserRole } from '@/lib/auth';

function hashOtp(userId: number, role: UserRole, otpCode: string): string {
  return createHash('sha256').update(`${role}:${userId}:${otpCode}`).digest('hex');
}

export function generateOtpCode(): string {
  return randomInt(100000, 1000000).toString();
}

export async function signOtpToken(
  userId: number,
  role: UserRole,
  otpCode: string
): Promise<string> {
  return new SignJWT({ uid: userId, role, h: hashOtp(userId, role, otpCode) })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(getJwtSecret());
}

export async function verifyOtpToken(
  token: string,
  userId: number,
  role: UserRole,
  inputOtp: string
): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), { algorithms: ['HS256'] });
    if (payload.uid !== userId || payload.role !== role || typeof payload.h !== 'string') {
      return false;
    }
    const expected = Buffer.from(payload.h, 'hex');
    const actual = Buffer.from(hashOtp(userId, role, inputOtp), 'hex');
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}
