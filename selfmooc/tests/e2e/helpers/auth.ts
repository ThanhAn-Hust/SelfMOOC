import fs from 'fs';
import path from 'path';
import { SignJWT } from 'jose';
import type { BrowserContext } from '@playwright/test';

function resolveJwtSecret(): string {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }
  const envLocalPath = path.resolve(process.cwd(), '.env.local');
  if (fs.existsSync(envLocalPath)) {
    const content = fs.readFileSync(envLocalPath, 'utf-8');
    const match = content.match(/^JWT_SECRET\s*=\s*(.+)$/m);
    if (match && match[1]) {
      return match[1].trim().replace(/^["']|["']$/g, '');
    }
  }
  return 'ci-test-secret-key-1234567890';
}

export async function injectSessionCookie(
  context: BrowserContext,
  user: { id: number; email: string; name: string; role: 'student' | 'teacher' | 'parent' },
  baseURL = 'http://localhost:3000'
) {
  const secret = new TextEncoder().encode(resolveJwtSecret());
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
