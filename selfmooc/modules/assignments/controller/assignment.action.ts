'use server';

import { ObjectId } from 'mongodb';
import { requireAuth, AuthError } from '@/lib/auth';
import { canAccessClass, isStudentEnrolledInClass, isTeacherOfClass } from '@/lib/access';
import { getErrorMessage } from '@/lib/action-result';
import { getMongoDb, pgPool } from '@/lib/db';
import { recordAuditEvent } from '@/lib/audit';
import { createAssignmentDB, getClassCourseIdDB } from '../models/assignment.model';
import {
  buildStudentExamSeed,
  recordExamViolation,
  seededShuffle,
  startOrResumeExamSession,
} from '../services/exam-session.service';

export async function getClassAssignmentsAction(classId: number) {
  try {
    const user = await requireAuth();
    if (!(await canAccessClass(user, classId))) {
      return { success: false, data: [] };
    }

    const res = await pgPool.query(
      `
      SELECT a.*,
        CASE WHEN $3 = 'student'
          THEN (SELECT COUNT(*) FROM submission s WHERE s.assignment_id = a.assignment_id AND s.student_id = $1)
          ELSE 0
        END as student_attempts
      FROM assignment a
      WHERE a.class_id = $2
      ORDER BY a.created_at DESC
    `,
      [user.id, classId, user.role]
    );
    return { success: true, data: res.rows };
  } catch {
    return { success: false, data: [] };
  }
}

export async function getCourseIdOfClassAction(classId: number) {
  try {
    const user = await requireAuth(['teacher']);
    if (!(await isTeacherOfClass(user.id, classId))) {
      return { success: false, courseId: null };
    }
    const courseId = await getClassCourseIdDB(classId);
    return { success: true, courseId };
  } catch {
    return { success: false, courseId: null };
  }
}

export async function createAssignmentAction(formData: FormData, selectedQuestionIds: number[]) {
  try {
    const user = await requireAuth(['teacher']);

    if (selectedQuestionIds.length === 0) {
      return { success: false, message: '⚠️ Vui lòng tick chọn ít nhất 1 câu hỏi từ Ngân hàng đề!' };
    }

    const classId = Number(formData.get('class_id'));
    if (!(await isTeacherOfClass(user.id, classId))) {
      return { success: false, message: 'Bạn không có quyền giao bài cho lớp này' };
    }

    const dueDateStr = formData.get('due_date') as string;
    const payload = {
      class_id: classId,
      teacher_id: user.id,
      title: formData.get('title') as string,
      description: formData.get('description') as string,
      assignment_type: formData.get('assignment_type') || 'quiz',
      due_date: dueDateStr ? new Date(dueDateStr) : null,
      time_limit_min: Number(formData.get('time_limit_min')) || null,
      max_attempts: formData.get('max_attempts') ? Number(formData.get('max_attempts')) : null,
    };

    if (!payload.title) return { success: false, message: 'Vui lòng nhập tên bài tập!' };

    await createAssignmentDB(payload, selectedQuestionIds);
    return { success: true, message: '✅ Đã giao bài tập thành công cho toàn bộ lớp!' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: 'Lỗi khi giao bài: ' + getErrorMessage(error) };
  }
}

export async function getAssignmentForStudentAction(assignmentId: number) {
  try {
    const user = await requireAuth(['student']);

    const assRes = await pgPool.query('SELECT * FROM assignment WHERE assignment_id = $1', [
      assignmentId,
    ]);
    if (assRes.rows.length === 0) return { success: false, message: 'Không tìm thấy bài tập' };
    const assignment = assRes.rows[0];

    if (!(await isStudentEnrolledInClass(user.id, assignment.class_id))) {
      return { success: false, message: 'Bạn không thuộc lớp học của bài tập này' };
    }

    if (assignment.due_date && new Date(assignment.due_date).getTime() < Date.now()) {
      return { success: false, message: '⏰ Bài tập này đã hết hạn nộp!' };
    }

    if (assignment.max_attempts) {
      const subRes = await pgPool.query(
        'SELECT COUNT(*) FROM submission WHERE assignment_id = $1 AND student_id = $2',
        [assignmentId, user.id]
      );
      const attempts = parseInt(subRes.rows[0].count, 10);
      if (attempts >= assignment.max_attempts) {
        return { success: false, message: '⚠️ Bạn đã hết số lần làm bài cho phép!' };
      }
    }

    const qRes = await pgPool.query(
      `
      SELECT q.question_id, q.question_type, q.mongo_id, aq.points, aq.display_order
      FROM assignment_question aq
      JOIN question q ON aq.question_id = q.question_id
      WHERE aq.assignment_id = $1
      ORDER BY aq.display_order ASC
    `,
      [assignmentId]
    );

    const pgQuestions = qRes.rows;
    if (pgQuestions.length === 0) {
      const examSession = await startOrResumeExamSession(
        assignmentId,
        user.id,
        assignment.time_limit_min ?? null
      );
      return { success: true, data: { assignment, questions: [], examSession } };
    }

    const mongoIds = pgQuestions.map((q) => new ObjectId(q.mongo_id));
    const db = await getMongoDb();
    const mongoQuestions = await db
      .collection('question_content')
      .find({ _id: { $in: mongoIds } })
      .toArray();

    const seed = buildStudentExamSeed(assignmentId, user.id);
    const examSession = await startOrResumeExamSession(
      assignmentId,
      user.id,
      assignment.time_limit_min ?? null
    );

    const safeQuestions = pgQuestions
      .map((pgQ) => {
        const content = mongoQuestions.find((m) => m._id.toString() === pgQ.mongo_id);
        if (!content) return null;

        const safeContent: Record<string, unknown> = {
          ...content,
          _id: content._id.toString(),
        };
        delete safeContent.correct_answer;
        delete safeContent.sample_answer;
        delete safeContent.explanation;
        delete safeContent.rubric;

        if (Array.isArray(safeContent.options)) {
          const mappedOptions = safeContent.options.map(
            (opt: { label?: string; text?: string }) => ({
              label: opt.label,
              text: opt.text,
            })
          );
          safeContent.options = seededShuffle(mappedOptions, `${seed}:q:${pgQ.question_id}`);
        }

        return {
          question_id: pgQ.question_id,
          question_type: pgQ.question_type,
          points: pgQ.points,
          content: safeContent,
        };
      })
      .filter((q) => q !== null);

    const shuffledQuestions = seededShuffle(safeQuestions, `${seed}:questions`);

    return {
      success: true,
      data: { assignment, questions: shuffledQuestions, examSession },
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    console.error(error);
    return { success: false, message: 'Lỗi hệ thống khi tải đề thi' };
  }
}

export async function reportExamViolationAction(sessionId: number, reason: string) {
  try {
    const user = await requireAuth(['student']);
    const result = await recordExamViolation(sessionId, user.id, reason, 3);
    if (result?.disqualified) {
      await recordAuditEvent({
        action: 'submission_disqualified',
        actorId: user.id,
        actorRole: user.role,
        targetId: sessionId,
        metadata: { reason, violationCount: result.violationCount },
      });
    }
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: 'Không thể ghi nhận vi phạm' };
  }
}

export async function getAssignmentSelectedQuestionsAction(assignmentId: number) {
  try {
    const user = await requireAuth(['teacher']);
    const ownerRes = await pgPool.query(
      'SELECT 1 FROM assignment WHERE assignment_id = $1 AND created_by = $2',
      [assignmentId, user.id]
    );
    if ((ownerRes.rowCount ?? 0) === 0) {
      return { success: false, data: [] };
    }

    const res = await pgPool.query(
      'SELECT question_id FROM assignment_question WHERE assignment_id = $1',
      [assignmentId]
    );
    return { success: true, data: res.rows.map((r) => r.question_id) };
  } catch {
    return { success: false, data: [] };
  }
}

export async function updateAssignmentAction(
  assignmentId: number,
  formData: FormData,
  selectedQuestionIds: number[]
) {
  try {
    const user = await requireAuth(['teacher']);

    if (selectedQuestionIds.length === 0) {
      return { success: false, message: '⚠️ Vui lòng tick chọn ít nhất 1 câu hỏi!' };
    }

    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');

      const dueDateStr = formData.get('due_date') as string;
      const maxAttempts = formData.get('max_attempts') ? Number(formData.get('max_attempts')) : null;

      const updateRes = await client.query(
        `
        UPDATE assignment 
        SET title = $1, description = $2, assignment_type = $3, time_limit_min = $4, due_date = $5, max_attempts = $6
        WHERE assignment_id = $7 AND created_by = $8
        RETURNING assignment_id
      `,
        [
          formData.get('title'),
          formData.get('description'),
          formData.get('assignment_type'),
          Number(formData.get('time_limit_min')) || null,
          dueDateStr ? new Date(dueDateStr) : null,
          maxAttempts,
          assignmentId,
          user.id,
        ]
      );

      if ((updateRes.rowCount ?? 0) === 0) {
        await client.query('ROLLBACK');
        return { success: false, message: 'Không tìm thấy bài tập hoặc bạn không có quyền sửa' };
      }

      await client.query('DELETE FROM assignment_question WHERE assignment_id = $1', [assignmentId]);

      for (let i = 0; i < selectedQuestionIds.length; i++) {
        await client.query(
          `
          INSERT INTO assignment_question (assignment_id, question_id, points, display_order) 
          VALUES ($1, $2, $3, $4)
        `,
          [assignmentId, selectedQuestionIds[i], 1, i + 1]
        );
      }

      await client.query('COMMIT');
      return { success: true, message: '✅ Đã cập nhật bài tập thành công!' };
    } catch (error) {
      await client.query('ROLLBACK');
      return { success: false, message: 'Lỗi cập nhật: ' + getErrorMessage(error) };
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
