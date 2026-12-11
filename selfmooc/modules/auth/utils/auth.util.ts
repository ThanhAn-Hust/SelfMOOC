import { SignJWT, jwtVerify } from 'jose';
import { AuthUser } from '../models/auth.model';

const MIN_SECRET_LENGTH = 16;

export function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error('JWT_SECRET environment variable must be set (min 16 chars)');
  }
  return new TextEncoder().encode(secret);
}

export async function signToken(payload: AuthUser): Promise<string> {
  return new SignJWT({
    id: payload.id,
    email: payload.email,
    name: payload.name,
    role: payload.role,
    avatar_url: payload.avatar_url ?? null,
    token_version: payload.token_version ?? 0,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getJwtSecret());
}

export async function verifyToken(token: string): Promise<AuthUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      algorithms: ['HS256'],
    });
    if (
      typeof payload.id !== 'number' ||
      typeof payload.name !== 'string' ||
      (payload.role !== 'student' && payload.role !== 'teacher' && payload.role !== 'parent')
    ) {
      return null;
    }
    return {
      id: payload.id,
      email: typeof payload.email === 'string' ? payload.email : '',
      name: payload.name,
      role: payload.role,
      avatar_url: typeof payload.avatar_url === 'string' ? payload.avatar_url : null,
      token_version: typeof payload.token_version === 'number' ? payload.token_version : 0,
    };
  } catch {
    return null;
  }
}
