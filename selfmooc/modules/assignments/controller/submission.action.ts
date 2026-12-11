'use server';

import { ObjectId } from 'mongodb';
import { requireAuth, AuthError } from '@/lib/auth';
import { isStudentEnrolledInClass } from '@/lib/access';
import { getMongoDb, pgPool } from '@/lib/db';
import { submitAssignmentDB } from '../models/submission.model';

export async function submitAssignmentAction(
  assignmentId: number,
  studentAnswers: Record<number, unknown>,
  timeSpentSec: number
) {
  try {
    const user = await requireAuth(['student']);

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

    let totalScore = 0;
    let maxScore = 0;
    let needsManualGrading = false;
    let correctCount = 0;
    const totalQuestions = pgQuestions.length;
    const formattedAnswers = [];

    for (const pgQ of pgQuestions) {
      const qContent = mongoQuestions.find((m) => m._id.toString() === pgQ.mongo_id);
      if (!qContent) continue;

      const studentAns = studentAnswers[pgQ.question_id];
      const points = parseFloat(pgQ.points);
      maxScore += points;

      let isCorrect = false;
      let pointsEarned = 0;

      if (pgQ.question_type === 'multiple_choice') {
        const correctIndex = Array.isArray(qContent.options)
          ? qContent.options.findIndex((opt: { is_correct?: boolean }) => opt.is_correct)
          : -1;
        if (studentAns === correctIndex) {
          isCorrect = true;
          pointsEarned = points;
          correctCount++;
        }
        formattedAnswers.push({
          pg_question_id: pgQ.question_id,
          question_type: 'multiple_choice',
          selected_index: studentAns,
          is_correct: isCorrect,
          points_earned: pointsEarned,
          points_max: points,
          auto_graded: true,
        });
      } else if (pgQ.question_type === 'true_false') {
        if (studentAns === qContent.correct_answer) {
          isCorrect = true;
          pointsEarned = points;
          correctCount++;
        }
        formattedAnswers.push({
          pg_question_id: pgQ.question_id,
          question_type: 'true_false',
          bool_answer: studentAns,
          is_correct: isCorrect,
          points_earned: pointsEarned,
          points_max: points,
          auto_graded: true,
        });
      } else if (pgQ.question_type === 'essay') {
        needsManualGrading = true;
        formattedAnswers.push({
          pg_question_id: pgQ.question_id,
          question_type: 'essay',
          text_answer: studentAns,
          is_correct: false,
          points_earned: 0,
          points_max: points,
          auto_graded: false,
        });
      }
      totalScore += pointsEarned;
    }

    const grade = maxScore > 0 ? (totalScore / maxScore) * 10 : 0;
    const status = needsManualGrading ? 'submitted' : 'graded';

    await submitAssignmentDB({
      assignment_id: assignmentId,
      student_id: user.id,
      answers: formattedAnswers,
      score: totalScore,
      max_score: maxScore,
      grade,
      status,
      total_time_sec: timeSpentSec,
    });

    return {
      success: true,
      message: '🎉 Nộp bài thành công!',
      data: {
        correctCount,
        totalQuestions,
        needsManualGrading,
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

export async function getPendingSubmissionsAction() {
  try {
    const user = await requireAuth(['teacher']);
    const res = await pgPool.query(
      `
      SELECT s.submission_id, s.submitted_at, a.title AS assignment_title, 
             st.name AS student_name, st.student_code
      FROM submission s
      JOIN assignment a ON s.assignment_id = a.assignment_id
      JOIN student st ON s.student_id = st.student_id
      WHERE a.created_by = $1 AND s.status = 'submitted'
      ORDER BY s.submitted_at ASC
    `,
      [user.id]
    );
    return { success: true, data: res.rows };
  } catch (error) {
    console.error(error);
    return { success: false, data: [] };
  }
}
