import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

function resolveDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  for (const file of ['.env.local', '.env']) {
    if (fs.existsSync(file)) {
      const content = fs.readFileSync(file, 'utf8');
      const match = content.match(/^DATABASE_URL=(.+)$/m);
      if (match) {
        return match[1].trim().replace(/^["']|["']$/g, '');
      }
    }
  }
  throw new Error('DATABASE_URL not found in env or .env.local');
}

async function main() {
  const databaseUrl = resolveDatabaseUrl();
  const pool = new Pool({ connectionString: databaseUrl, connectionTimeoutMillis: 8000 });
  const client = await pool.connect();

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

    console.log(
      JSON.stringify({
        ok: true,
        teacher: { id: teacherId, email: 'teacher.devtest@selfmooc.local' },
        parent: { id: parentId, email: 'parent.devtest@selfmooc.local' },
        student: { id: studentId, code: 'DEVTEST01' },
        courseId,
        classId,
      })
    );
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
