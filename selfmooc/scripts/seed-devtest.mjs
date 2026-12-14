import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const { Pool } = require('pg');
const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');

function resolveEnvVar(name) {
  if (process.env[name]) return process.env[name];
  for (const file of ['.env.local', '.env']) {
    if (fs.existsSync(file)) {
      const content = fs.readFileSync(file, 'utf8');
      const match = content.match(new RegExp(`^${name}=(.+)$`, 'm'));
      if (match) {
        return match[1].trim().replace(/^["']|["']$/g, '');
      }
    }
  }
  throw new Error(`${name} not found in env or .env.local`);
}

async function main() {
  const databaseUrl = resolveEnvVar('DATABASE_URL');
  const mongoUri = resolveEnvVar('MONGODB_URI');

  const pool = new Pool({ connectionString: databaseUrl, connectionTimeoutMillis: 8000 });
  const mongoClient = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 4000 });

  const client = await pool.connect();
  let db = null;
  try {
    await mongoClient.connect();
    db = mongoClient.db();
  } catch (err) {
    console.warn('MongoDB unavailable, seeding Postgres-only:', err.message);
  }

  try {
    const passwordHash = await bcrypt.hash('devtest123', 10);

    // 1. Teacher devtest
    let res = await client.query('SELECT teacher_id FROM teacher WHERE email = $1', [
      'teacher.devtest@selfmooc.local',
    ]);
    let teacherId = res.rows[0]?.teacher_id;
    if (!teacherId) {
      res = await client.query(
        `INSERT INTO teacher (name, email, password_hash, is_active)
         VALUES ($1, $2, $3, true)
         RETURNING teacher_id`,
        ['GV DevTest', 'teacher.devtest@selfmooc.local', passwordHash]
      );
      teacherId = res.rows[0].teacher_id;
    } else {
      await client.query('UPDATE teacher SET password_hash = $1, is_active = true WHERE teacher_id = $2', [
        passwordHash,
        teacherId,
      ]);
    }

    // 2. Parent devtest
    res = await client.query('SELECT parent_id FROM parent WHERE email = $1', [
      'parent.devtest@selfmooc.local',
    ]);
    let parentId = res.rows[0]?.parent_id;
    if (!parentId) {
      res = await client.query(
        `INSERT INTO parent (name, email, password_hash, is_active)
         VALUES ($1, $2, $3, true)
         RETURNING parent_id`,
        ['PH DevTest', 'parent.devtest@selfmooc.local', passwordHash]
      );
      parentId = res.rows[0].parent_id;
    } else {
      await client.query('UPDATE parent SET password_hash = $1, is_active = true WHERE parent_id = $2', [
        passwordHash,
        parentId,
      ]);
    }

    // 3. Student devtest
    res = await client.query('SELECT student_id FROM student WHERE student_code = $1', ['DEVTEST01']);
    let studentId = res.rows[0]?.student_id;
    if (!studentId) {
      res = await client.query(
        `INSERT INTO student (student_code, name, password_hash, is_active)
         VALUES ($1, $2, $3, true)
         RETURNING student_id`,
        ['DEVTEST01', 'HS DevTest', passwordHash]
      );
      studentId = res.rows[0].student_id;
    } else {
      await client.query('UPDATE student SET password_hash = $1, is_active = true WHERE student_id = $2', [
        passwordHash,
        studentId,
      ]);
    }

    // 4. Link parent <-> student
    const psCheck = await client.query(
      'SELECT 1 FROM parent_student WHERE parent_id = $1 AND student_id = $2',
      [parentId, studentId]
    );
    if (psCheck.rowCount === 0) {
      await client.query(
        'INSERT INTO parent_student (parent_id, student_id, relationship) VALUES ($1, $2, $3)',
        [parentId, studentId, 'mother']
      );
    }

    // 5. Course
    res = await client.query('SELECT course_id FROM course WHERE code = $1', ['DEVTEST-101']);
    let courseId = res.rows[0]?.course_id;
    if (!courseId) {
      res = await client.query(
        `INSERT INTO course (name, code, description, created_by, thumbnail_url, theme_color)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING course_id`,
        ['Toán học DevTest', 'DEVTEST-101', 'Khóa học mẫu kiểm thử UI đa vai trò', teacherId, null, '#1F5E5B']
      );
      courseId = res.rows[0].course_id;
    }

    // 6. Class
    res = await client.query('SELECT class_id FROM class WHERE course_id = $1 AND teacher_id = $2 LIMIT 1', [
      courseId,
      teacherId,
    ]);
    let classId = res.rows[0]?.class_id;
    if (!classId) {
      res = await client.query(
        `INSERT INTO class (course_id, teacher_id, name, academic_year, semester, max_students)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING class_id`,
        [courseId, teacherId, 'Lớp DevTest 5A', '2025-2026', 1, 30]
      );
      classId = res.rows[0].class_id;
    }

    // 7. Enrollment
    const enrCheck = await client.query(
      'SELECT 1 FROM enrollment WHERE class_id = $1 AND student_id = $2',
      [classId, studentId]
    );
    if (enrCheck.rowCount === 0) {
      await client.query(
        'INSERT INTO enrollment (class_id, student_id, status) VALUES ($1, $2, $3)',
        [classId, studentId, 'active']
      );
    }

    // 8. Class schedule
    const schCheck = await client.query('SELECT 1 FROM class_schedule WHERE class_id = $1 LIMIT 1', [classId]);
    if (schCheck.rowCount === 0) {
      await client.query(
        'INSERT INTO class_schedule (class_id, day_of_week, start_time, end_time, room) VALUES ($1, $2, $3, $4, $5)',
        [classId, 1, '19:00', '20:30', 'Phòng 101']
      );
    }

    // 9. Questions (1 multiple_choice + 1 essay) when MongoDB is available
    let qRes = await client.query(
      'SELECT question_id, question_type FROM question WHERE course_id = $1 AND is_active = true ORDER BY question_id ASC',
      [courseId]
    );
    let questionIds = qRes.rows.map((r) => r.question_id);
    if (questionIds.length === 0 && db) {
      const q1Mongo = await db.collection('question_content').insertOne({
        text: 'Kết quả của phép tính 15 + 27 bằng bao nhiêu?',
        options: [
          { label: 'A', text: '40', is_correct: false },
          { label: 'B', text: '42', is_correct: true },
          { label: 'C', text: '44', is_correct: false },
          { label: 'D', text: '32', is_correct: false },
        ],
        created_at: new Date(),
        updated_at: new Date(),
      });
      const q1Pg = await client.query(
        `INSERT INTO question (course_id, created_by, question_type, chapter, difficulty, mongo_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING question_id`,
        [courseId, teacherId, 'multiple_choice', '1', 1, q1Mongo.insertedId.toString()]
      );

      const q2Mongo = await db.collection('question_content').insertOne({
        text: 'Hãy giải thích ngắn gọn công thức tính chu vi hình chữ nhật.',
        sample_answer: 'Chu vi hình chữ nhật bằng (chiều dài + chiều rộng) × 2.',
        created_at: new Date(),
        updated_at: new Date(),
      });
      const q2Pg = await client.query(
        `INSERT INTO question (course_id, created_by, question_type, chapter, difficulty, mongo_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING question_id`,
        [courseId, teacherId, 'essay', '1', 2, q2Mongo.insertedId.toString()]
      );

      questionIds = [q1Pg.rows[0].question_id, q2Pg.rows[0].question_id];
    }

    // 10. Assignment 1 (for student exam room capture)
    let assRes = await client.query(
      'SELECT assignment_id FROM assignment WHERE class_id = $1 AND title = $2 LIMIT 1',
      [classId, 'Kiểm tra thử DevTest (15 phút)']
    );
    let assignmentId = assRes.rows[0]?.assignment_id;
    if (!assignmentId) {
      assRes = await client.query(
        `INSERT INTO assignment (class_id, created_by, title, description, assignment_type, due_date, time_limit_min, max_attempts, total_points, is_published)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true)
         RETURNING assignment_id`,
        [
          classId,
          teacherId,
          'Kiểm tra thử DevTest (15 phút)',
          'Đọc kỹ đề bài và hoàn thành tất cả câu hỏi trước khi hết giờ.',
          'quiz',
          new Date(Date.now() + 7 * 24 * 3600 * 1000),
          15,
          5,
          questionIds.length,
        ]
      );
      assignmentId = assRes.rows[0].assignment_id;
      for (let i = 0; i < questionIds.length; i++) {
        await client.query(
          'INSERT INTO assignment_question (assignment_id, question_id, display_order, points) VALUES ($1, $2, $3, $4)',
          [assignmentId, questionIds[i], i + 1, 1]
        );
      }
    }

    // 11. Pending submission (for teacher /grading & /grading/[submissionId] capture)
    let submissionId = null;
    if (db && questionIds.length >= 2) {
      let subRes = await client.query(
        'SELECT submission_id FROM submission WHERE assignment_id = $1 AND student_id = $2 LIMIT 1',
        [assignmentId, studentId]
      );
      submissionId = subRes.rows[0]?.submission_id;
      if (!submissionId) {
        subRes = await client.query(
          `INSERT INTO submission (assignment_id, student_id, attempt_number, score, max_score, grade, status)
           VALUES ($1, $2, 1, 1, 2, 5, 'pending_grading')
           RETURNING submission_id`,
          [assignmentId, studentId]
        );
        submissionId = subRes.rows[0].submission_id;
        const mongoSub = await db.collection('validation').insertOne({
          pg_submission_id: submissionId,
          pg_assignment_id: assignmentId,
          pg_student_id: studentId,
          attempt_number: 1,
          answers: [
            {
              pg_question_id: questionIds[0],
              question_type: 'multiple_choice',
              selected_index: 1,
              is_correct: true,
              points_earned: 1,
              points_max: 1,
            },
            {
              pg_question_id: questionIds[1],
              question_type: 'essay',
              text_answer: 'Chu vi hình chữ nhật bằng tổng chiều dài cộng chiều rộng rồi nhân với 2.',
              is_correct: null,
              points_earned: 0,
              points_max: 1,
            },
          ],
          submitted_at: new Date(),
          total_time_sec: 120,
        });
        await client.query('UPDATE submission SET mongo_id = $1 WHERE submission_id = $2', [
          mongoSub.insertedId.toString(),
          submissionId,
        ]);
      }
    }

    console.log(
      JSON.stringify({
        ok: true,
        teacher: { id: teacherId, email: 'teacher.devtest@selfmooc.local' },
        parent: { id: parentId, email: 'parent.devtest@selfmooc.local' },
        student: { id: studentId, code: 'DEVTEST01' },
        courseId,
        classId,
        assignmentId,
        submissionId,
      })
    );
  } finally {
    client.release();
    await pool.end();
    await mongoClient.close().catch(() => {});
  }
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
