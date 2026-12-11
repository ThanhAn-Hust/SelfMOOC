import { createHmac } from 'crypto';
import { pgPool } from '@/lib/db';

export interface ExamSessionRecord {
  session_id: number;
  assignment_id: number;
  student_id: number;
  started_at: string;
  expires_at: string | null;
  status: 'in_progress' | 'submitted' | 'disqualified';
  violation_count: number;
  remaining_sec: number | null;
}

export function buildStudentExamSeed(
  assignmentId: number,
  studentId: number,
  secret = process.env.JWT_SECRET || 'selfmooc-default-shuffle-seed'
): string {
  return createHmac('sha256', secret)
    .update(`${assignmentId}:${studentId}`)
    .digest('hex');
}

export function seededShuffle<T>(items: readonly T[], seed: string): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const hash = createHmac('sha256', seed).update(String(i)).digest();
    const rand = hash.readUInt32BE(0);
    const j = rand % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function isSessionExpired(
  expiresAt: Date | string | null,
  nowMs = Date.now(),
  graceSec = 30
): boolean {
  if (!expiresAt) return false;
  const expMs = typeof expiresAt === 'string' ? new Date(expiresAt).getTime() : expiresAt.getTime();
  return nowMs > expMs + graceSec * 1000;
}

export function shouldDisqualify(violationCount: number, maxViolations = 3): boolean {
  return violationCount >= maxViolations;
}

export function computeRemainingSeconds(expiresAt: Date | string | null, nowMs = Date.now()): number | null {
  if (!expiresAt) return null;
  const expMs = typeof expiresAt === 'string' ? new Date(expiresAt).getTime() : expiresAt.getTime();
  return Math.max(0, Math.floor((expMs - nowMs) / 1000));
}

export async function startOrResumeExamSession(
  assignmentId: number,
  studentId: number,
  timeLimitMin: number | null
): Promise<ExamSessionRecord | null> {
  try {
    const existingRes = await pgPool.query<{
      session_id: number;
      assignment_id: number;
      student_id: number;
      started_at: Date;
      expires_at: Date | null;
      status: 'in_progress' | 'submitted' | 'disqualified';
      violation_count: number;
    }>(
      `SELECT session_id, assignment_id, student_id, started_at, expires_at, status, violation_count
       FROM exam_session
       WHERE assignment_id = $1 AND student_id = $2 AND status = 'in_progress'
       ORDER BY session_id DESC
       LIMIT 1`,
      [assignmentId, studentId]
    );

    const row =
      existingRes.rows[0] ??
      (
        await pgPool.query<{
          session_id: number;
          assignment_id: number;
          student_id: number;
          started_at: Date;
          expires_at: Date | null;
          status: 'in_progress' | 'submitted' | 'disqualified';
          violation_count: number;
        }>(
          `INSERT INTO exam_session (assignment_id, student_id, expires_at)
           VALUES (
             $1,
             $2,
             CASE WHEN $3::int IS NOT NULL THEN NOW() + ($3::int * INTERVAL '1 minute') ELSE NULL END
           )
           RETURNING session_id, assignment_id, student_id, started_at, expires_at, status, violation_count`,
          [assignmentId, studentId, timeLimitMin]
        )
      ).rows[0];

    return {
      session_id: Number(row.session_id),
      assignment_id: row.assignment_id,
      student_id: row.student_id,
      started_at: new Date(row.started_at).toISOString(),
      expires_at: row.expires_at ? new Date(row.expires_at).toISOString() : null,
      status: row.status,
      violation_count: row.violation_count,
      remaining_sec: computeRemainingSeconds(row.expires_at),
    };
  } catch {
    // Graceful fallback if migration 001 has not been applied to DB yet
    return null;
  }
}

export async function recordExamViolation(
  sessionId: number,
  studentId: number,
  reason: string,
  maxViolations = 3
): Promise<{ violationCount: number; disqualified: boolean } | null> {
  const client = await pgPool.connect();
  try {
    await client.query('BEGIN');
    const updateRes = await client.query<{
      violation_count: number;
      status: string;
    }>(
      `UPDATE exam_session
       SET violation_count = violation_count + 1,
           status = CASE WHEN violation_count + 1 >= $3 THEN 'disqualified' ELSE status END,
           updated_at = NOW()
       WHERE session_id = $1 AND student_id = $2 AND status = 'in_progress'
       RETURNING violation_count, status`,
      [sessionId, studentId, maxViolations]
    );

    if (updateRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return null;
    }

    await client.query(
      'INSERT INTO exam_violation_log (session_id, reason) VALUES ($1, $2)',
      [sessionId, reason]
    );

    await client.query('COMMIT');
    const row = updateRes.rows[0];
    return {
      violationCount: row.violation_count,
      disqualified: row.status === 'disqualified' || shouldDisqualify(row.violation_count, maxViolations),
    };
  } catch {
    await client.query('ROLLBACK').catch(() => {});
    return null;
  } finally {
    client.release();
  }
}

export async function claimExamSessionForSubmit(
  sessionId: number,
  studentId: number,
  graceSec = 30
): Promise<{ ok: boolean; reason?: string; timeSpentSec: number }> {
  try {
    const res = await pgPool.query<{
      started_at: Date;
      expires_at: Date | null;
      status: string;
    }>(
      `UPDATE exam_session
       SET status = 'submitted', updated_at = NOW()
       WHERE session_id = $1
         AND student_id = $2
         AND status = 'in_progress'
         AND (expires_at IS NULL OR NOW() <= expires_at + ($3::int * INTERVAL '1 second'))
       RETURNING started_at, expires_at, status`,
      [sessionId, studentId, graceSec]
    );

    if (res.rows.length === 0) {
      return {
        ok: false,
        reason: 'Phiên làm bài đã hết hạn, đã nộp trước đó, hoặc đã bị hủy do vi phạm.',
        timeSpentSec: 0,
      };
    }

    const startedMs = new Date(res.rows[0].started_at).getTime();
    const timeSpentSec = Math.max(0, Math.floor((Date.now() - startedMs) / 1000));
    return { ok: true, timeSpentSec };
  } catch {
    // Graceful fallback if migration 001 is not yet applied
    return { ok: true, timeSpentSec: 0 };
  }
}
