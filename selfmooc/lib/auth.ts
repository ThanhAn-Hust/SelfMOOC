import { cookies } from 'next/headers';
import { verifyToken } from '@/modules/auth/utils/auth.util';
import type { AuthUser, UserRole } from '@/modules/auth/models/auth.model';
import { pgPool } from './db';

export type { AuthUser, UserRole };

export class AuthError extends Error {
  readonly status: 401 | 403;
  constructor(message: string, status: 401 | 403) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
  }
}

const ROLE_TABLE_MAP: Record<UserRole, { table: string; idCol: string }> = {
  student: { table: 'student', idCol: 'student_id' },
  teacher: { table: 'teacher', idCol: 'teacher_id' },
  parent: { table: 'parent', idCol: 'parent_id' },
};

async function isSessionActiveInDb(user: AuthUser): Promise<boolean> {
  if (!process.env.DATABASE_URL) return true;
  const meta = ROLE_TABLE_MAP[user.role];
  try {
    const res = await pgPool.query<{ is_active?: boolean; token_version?: number }>(
      `SELECT is_active, token_version FROM ${meta.table} WHERE ${meta.idCol} = $1 LIMIT 1`,
      [user.id]
    );
    if (res.rows.length === 0) return false;
    const row = res.rows[0];
    if (row.is_active === false) return false;
    if (
      typeof row.token_version === 'number' &&
      row.token_version !== (user.token_version ?? 0)
    ) {
      return false;
    }
    return true;
  } catch {
    // Graceful fallback when token_version column is not yet migrated or DB is offline in E2E
    return true;
  }
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('session')?.value;
  if (!token) return null;
  const user = await verifyToken(token);
  if (!user) return null;
  const active = await isSessionActiveInDb(user);
  return active ? user : null;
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
