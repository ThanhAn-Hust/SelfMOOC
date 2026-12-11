import { pgPool } from './db';
import type { AuthUser } from './auth';

export async function isTeacherOfClass(teacherId: number, classId: number): Promise<boolean> {
  const res = await pgPool.query(
    'SELECT 1 FROM class WHERE class_id = $1 AND teacher_id = $2 LIMIT 1',
    [classId, teacherId]
  );
  return (res.rowCount ?? 0) > 0;
}

export async function isStudentEnrolledInClass(studentId: number, classId: number): Promise<boolean> {
  const res = await pgPool.query(
    'SELECT 1 FROM enrollment WHERE class_id = $1 AND student_id = $2 LIMIT 1',
    [classId, studentId]
  );
  return (res.rowCount ?? 0) > 0;
}

export async function isParentOfStudent(parentId: number, studentId: number): Promise<boolean> {
  const res = await pgPool.query(
    'SELECT 1 FROM parent_student WHERE parent_id = $1 AND student_id = $2 LIMIT 1',
    [parentId, studentId]
  );
  return (res.rowCount ?? 0) > 0;
}

export async function canAccessClass(user: AuthUser, classId: number): Promise<boolean> {
  if (user.role === 'teacher') {
    return isTeacherOfClass(user.id, classId);
  }
  if (user.role === 'student') {
    return isStudentEnrolledInClass(user.id, classId);
  }
  if (user.role === 'parent') {
    const res = await pgPool.query(
      `SELECT 1
       FROM parent_student ps
       JOIN enrollment e ON ps.student_id = e.student_id
       WHERE ps.parent_id = $1 AND e.class_id = $2
       LIMIT 1`,
      [user.id, classId]
    );
    return (res.rowCount ?? 0) > 0;
  }
  return false;
}

export async function isTeacherOfCourse(teacherId: number, courseId: number): Promise<boolean> {
  const res = await pgPool.query(
    'SELECT 1 FROM course WHERE course_id = $1 AND teacher_id = $2 LIMIT 1',
    [courseId, teacherId]
  );
  return (res.rowCount ?? 0) > 0;
}

export async function canAccessCourse(user: AuthUser, courseId: number): Promise<boolean> {
  if (user.role === 'teacher') {
    return isTeacherOfCourse(user.id, courseId);
  }
  if (user.role === 'student') {
    const res = await pgPool.query(
      `SELECT 1
       FROM enrollment e
       JOIN class c ON e.class_id = c.class_id
       WHERE e.student_id = $1 AND c.course_id = $2
       LIMIT 1`,
      [user.id, courseId]
    );
    return (res.rowCount ?? 0) > 0;
  }
  return false;
}

export async function canTeacherChatWithParent(
  teacherId: number,
  parentId: number,
  studentId: number
): Promise<boolean> {
  const res = await pgPool.query(
    `SELECT 1
     FROM class c
     JOIN enrollment e ON c.class_id = e.class_id
     JOIN parent_student ps ON e.student_id = ps.student_id
     WHERE c.teacher_id = $1 AND ps.parent_id = $2 AND ps.student_id = $3
     LIMIT 1`,
    [teacherId, parentId, studentId]
  );
  return (res.rowCount ?? 0) > 0;
}
