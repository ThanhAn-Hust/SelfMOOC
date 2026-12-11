'use server';

import { ObjectId } from 'mongodb';
import { requireAuth, AuthError } from '@/lib/auth';
import { isStudentEnrolledInClass } from '@/lib/access';
import { checkRateLimit } from '@/lib/rate-limit';
import { getMongoDb, pgPool } from '@/lib/db';
import { submitAssignmentDB } from '../models/submission.model';
import { autoGradeSubmission, type GradingQuestionInput } from '../services/grading.service';
import {
  buildStudentExamSeed,
  claimExamSessionForSubmit,
  seededShuffle,
} from '../services/exam-session.service';

export async function submitAssignmentAction(
  assignmentId: number,
  studentAnswers: Record<number, unknown>,
  timeSpentSec: number,
  sessionId?: number
) {
  try {
    const user = await requireAuth(['student']);

    const rate = await checkRateLimit(`submit:${user.id}:${assignmentId}`, 5, 60_000);
    if (!rate.allowed) {
      return { success: false, message: 'Bạn nộp bài quá nhanh. Vui lòng thử lại sau.' };
    }

    const assRes = await pgPool.query(
      'SELECT class_id, due_date, max_attempts FROM assignment WHERE assignment_id = $1',
      [assignmentId]
    );
    if (assRes.rows.length === 0) {
      return { success: false, message: 'Không tìm thấy bài tập' };
    }
    const assignment = assRes.rows[0];

    if (!(await isStudentEnrolledInClass(user.id, assignment.class_id))) {
      return { success: false, message: 'Bạn không thuộc lớp học của bài tập này' };
    }

    if (assignment.due_date && new Date(assignment.due_date).getTime() < Date.now()) {
      return { success: false, message: '⏰ Đã quá hạn nộp bài!' };
    }

    if (assignment.max_attempts) {
      const countRes = await pgPool.query(
        'SELECT COUNT(*) FROM submission WHERE assignment_id = $1 AND student_id = $2',
        [assignmentId, user.id]
      );
      const attempts = parseInt(countRes.rows[0].count, 10);
      if (attempts >= assignment.max_attempts) {
        return { success: false, message: '⚠️ Bạn đã hết số lần làm bài cho phép!' };
      }
    }

    const qRes = await pgPool.query(
      `
      SELECT q.question_id, q.question_type, q.mongo_id, aq.points
      FROM assignment_question aq
      JOIN question q ON aq.question_id = q.question_id
      WHERE aq.assignment_id = $1
    `,
      [assignmentId]
    );

    const pgQuestions = qRes.rows;
    const mongoIds = pgQuestions.map((q) => new ObjectId(q.mongo_id));

    const db = await getMongoDb();
    const mongoQuestions = await db
      .collection('question_content')
      .find({ _id: { $in: mongoIds } })
      .toArray();

    let effectiveTimeSpentSec = timeSpentSec;
    if (typeof sessionId === 'number' && Number.isInteger(sessionId) && sessionId > 0) {
      const claim = await claimExamSessionForSubmit(sessionId, user.id, 30);
      if (!claim.ok) {
        return { success: false, message: claim.reason || 'Phiên làm bài không hợp lệ' };
      }
      if (claim.timeSpentSec > 0) {
        effectiveTimeSpentSec = claim.timeSpentSec;
      }
    }

    const seed = buildStudentExamSeed(assignmentId, user.id);
    const gradingInputs: GradingQuestionInput[] = [];
    for (const pgQ of pgQuestions) {
      const qContent = mongoQuestions.find((m) => m._id.toString() === pgQ.mongo_id);
      if (!qContent) continue;
      const shuffledOptions = Array.isArray(qContent.options)
        ? seededShuffle(qContent.options, `${seed}:q:${pgQ.question_id}`)
        : qContent.options;
      gradingInputs.push({
        question_id: pgQ.question_id,
        question_type: pgQ.question_type,
        points: parseFloat(pgQ.points),
        options: shuffledOptions,
        correct_answer: qContent.correct_answer,
      });
    }

    const graded = autoGradeSubmission(gradingInputs, studentAnswers);

    await submitAssignmentDB({
      assignment_id: assignmentId,
      student_id: user.id,
      answers: graded.formattedAnswers,
      score: graded.totalScore,
      max_score: graded.maxScore,
      grade: graded.grade,
      status: graded.status,
      total_time_sec: effectiveTimeSpentSec,
    });

    return {
      success: true,
      message: '🎉 Nộp bài thành công!',
      data: {
        correctCount: graded.correctCount,
        totalQuestions: graded.totalQuestions,
        needsManualGrading: graded.needsManualGrading,
      },
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    console.error(error);
    return { success: false, message: 'Lỗi hệ thống khi nộp bài' };
  }
}

export async function getMySubmissionsAction() {
  try {
    const user = await requireAuth(['student']);
    const res = await pgPool.query(
      `
      SELECT s.submission_id, a.title, a.assignment_type, s.status, s.grade, s.score, s.max_score, s.submitted_at
      FROM submission s
      JOIN assignment a ON s.assignment_id = a.assignment_id
      WHERE s.student_id = $1
      ORDER BY s.submitted_at DESC
    `,
      [user.id]
    );
    return { success: true, data: res.rows };
  } catch (error) {
    console.error(error);
    return { success: false, data: [] };
  }
}

export async function getPendingSubmissionsAction(options?: { limit?: number; offset?: number }) {
  try {
    const user = await requireAuth(['teacher']);
    const limit = Math.min(Math.max(1, options?.limit ?? 50), 100);
    const offset = Math.max(0, options?.offset ?? 0);
    const res = await pgPool.query(
      `
      SELECT s.submission_id, s.submitted_at, a.title AS assignment_title, 
             st.name AS student_name, st.student_code
      FROM submission s
      JOIN assignment a ON s.assignment_id = a.assignment_id
      JOIN student st ON s.student_id = st.student_id
      WHERE a.created_by = $1 AND s.status = 'submitted'
      ORDER BY s.submitted_at ASC
      LIMIT $2 OFFSET $3
    `,
      [user.id, limit, offset]
    );
    return { success: true, data: res.rows };
  } catch (error) {
    console.error(error);
    return { success: false, data: [] };
  }
}
