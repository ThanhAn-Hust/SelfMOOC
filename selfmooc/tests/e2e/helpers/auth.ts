import { SignJWT } from 'jose';
import type { BrowserContext } from '@playwright/test';

export function resolveTestJwtSecret(): string {
  return process.env.JWT_SECRET || 'ci-test-secret-key-1234567890';
}

export async function injectSessionCookie(
  context: BrowserContext,
  user: { id: number; email: string; name: string; role: 'student' | 'teacher' | 'parent' },
  baseURL = 'http://localhost:3000'
) {
  const secret = new TextEncoder().encode(resolveTestJwtSecret());
  const token = await new SignJWT(user)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(secret);

  await context.addCookies([
    {
      name: 'session',
      value: token,
      url: baseURL,
      httpOnly: true,
      sameSite: 'Lax',
    },
  ]);
}
