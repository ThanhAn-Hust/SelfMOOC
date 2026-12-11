import { getMongoDb } from './db';
import type { UserRole } from './auth';

export type AuditAction =
  | 'login_failed'
  | 'login_success'
  | 'password_changed'
  | 'grade_updated'
  | 'submission_disqualified'
  | 'class_deleted';

export interface AuditEventInput {
  action: AuditAction;
  actorId?: number;
  actorRole?: UserRole;
  targetId?: string | number;
  metadata?: Record<string, unknown>;
}

export async function recordAuditEvent(event: AuditEventInput): Promise<void> {
  try {
    const db = await getMongoDb();
    await db.collection('security_audit_log').insertOne({
      ...event,
      created_at: new Date(),
    });
  } catch (err) {
    console.error('Audit log write failed:', err);
  }
}
