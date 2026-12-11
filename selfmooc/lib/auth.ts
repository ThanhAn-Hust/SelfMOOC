import { cookies } from 'next/headers';
import { verifyToken } from '@/modules/auth/utils/auth.util';
import type { AuthUser, UserRole } from '@/modules/auth/models/auth.model';

export type { AuthUser, UserRole };

export class AuthError extends Error {
  readonly status: 401 | 403;
  constructor(message: string, status: 401 | 403) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
  }
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('session')?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function requireAuth(allowedRoles?: readonly UserRole[]): Promise<AuthUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new AuthError('Chưa đăng nhập hoặc phiên đăng nhập đã hết hạn', 401);
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new AuthError('Bạn không có quyền thực hiện thao tác này', 403);
  }
  return user;
}
