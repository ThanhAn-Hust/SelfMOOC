import type { UserRole } from '@/lib/auth';

export function isOwnMessage(
  msg: { sender_id: number | string; sender_role?: string },
  user: { id: number; role: UserRole }
): boolean {
  return Number(msg.sender_id) === user.id && msg.sender_role === user.role;
}
