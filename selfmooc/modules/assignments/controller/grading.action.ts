'use server';

import { pgPool, getMongoDb } from '@/lib/db';
import { requireAuth, AuthError } from '@/lib/auth';
import { getErrorMessage } from '@/lib/action-result';
import { recordAuditEvent } from '@/lib/audit';

export async function getSubmissionDetailAction(submissionId: number) {
  try {
    const user = await requireAuth(['teacher']);

    const subRes = await pgPool.query(
      `
      SELECT s.*, a.title as assignment_title, st.name as student_name, st.student_code
      FROM submission s
      JOIN assignment a ON s.assignment_id = a.assignment_id
      JOIN student st ON s.student_id = st.student_id
      WHERE s.submission_id = $1 AND a.created_by = $2
    `,
      [submissionId, user.id]
    );

    if (subRes.rows.length === 0) {
      return { success: false, message: 'Không tìm thấy bài nộp hoặc bạn không có quyền xem' };
    }
    const submission = subRes.rows[0];

    const db = await getMongoDb();
    const validation = await db
      .collection('validation')
      .findOne({ pg_submission_id: submissionId });

    return { success: true, data: { submission, answers: validation?.answers || [] } };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: 'Lỗi lấy dữ liệu chấm bài' };
  }
}

export async function saveGradeAction(
  submissionId: number,
  manualGrades: Record<number, { points: number; comment: string }>
) {
  try {
    const user = await requireAuth(['teacher']);

    const ownerCheck = await pgPool.query(
      `SELECT a.title, s.student_id
       FROM submission s
       JOIN assignment a ON s.assignment_id = a.assignment_id
       WHERE s.submission_id = $1 AND a.created_by = $2`,
      [submissionId, user.id]
    );

    if (ownerCheck.rows.length === 0) {
      return { success: false, message: 'Bạn không có quyền chấm bài nộp này' };
    }

    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');

      const db = await getMongoDb();
      const validation = await db
        .collection('validation')
        .findOne({ pg_submission_id: submissionId });
      if (!validation) throw new Error('Không tìm thấy dữ liệu bài làm');

      let totalScore = 0;
      const answers = Array.isArray(validation.answers) ? validation.answers : [];
      const maxScore = answers.reduce(
        (sum: number, ans: { points_max?: number }) => sum + (ans.points_max || 0),
        0
      );

      const updatedAnswers = answers.map(
        (ans: {
          pg_question_id: number;
          points_earned?: number;
          points_max?: number;
          teacher_comment?: string;
          is_correct?: boolean;
        }) => {
          if (manualGrades[ans.pg_question_id]) {
            ans.points_earned = manualGrades[ans.pg_question_id].points;
            ans.teacher_comment = manualGrades[ans.pg_question_id].comment;
            ans.is_correct = ans.points_earned > 0;
          }
          totalScore += ans.points_earned || 0;
          return ans;
        }
      );

      const finalGrade = maxScore > 0 ? (totalScore / maxScore) * 10 : 0;

      await db
        .collection('validation')
        .updateOne({ pg_submission_id: submissionId }, { $set: { answers: updatedAnswers } });

      await client.query(
        `
        UPDATE submission 
        SET score = $1, grade = $2, status = 'graded' 
        WHERE submission_id = $3
      `,
        [totalScore, finalGrade, submissionId]
      );

      const subInfo = ownerCheck.rows[0];
      await db.collection('notification').insertOne({
        recipient_id: subInfo.student_id,
        recipient_type: 'student',
        type: 'submission_graded',
        title: 'Thầy/Cô đã chấm bài của bạn!',
        body: `Bài tập "${subInfo.title}" đã có điểm. Vào Nhật ký học tập để xem chi tiết nhé!`,
        is_read: false,
        created_at: new Date(),
      });

      await client.query('COMMIT');
      await recordAuditEvent({
        action: 'grade_updated',
        actorId: user.id,
        actorRole: user.role,
        targetId: submissionId,
        metadata: { totalScore, finalGrade },
      });
      return { success: true, message: '✅ Chấm bài thành công!' };
    } catch (error) {
      await client.query('ROLLBACK');
      return { success: false, message: getErrorMessage(error) };
    } finally {
      client.release();
    }
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: getErrorMessage(error) };
  }
}
