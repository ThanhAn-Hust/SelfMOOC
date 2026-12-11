'use server';

import { requireAuth, AuthError } from '@/lib/auth';
import { canAccessClass, isTeacherOfClass } from '@/lib/access';
import { getErrorMessage } from '@/lib/action-result';
import { getMongoDb } from '@/lib/db';
import {
  getClassesByTeacherDB,
  createClassDB,
  removeStudentFromClassDB,
  getAttendanceListDB,
  getClassStudentsDB,
  enrollStudentByCodeDB,
  getClassAndCourseDocumentsDB,
  saveBulkAttendanceDB,
  getAttendanceHistoryDB,
} from '../models/class.model';

export async function getMyClassesListAction() {
  try {
    const user = await requireAuth(['teacher']);
    const classes = await getClassesByTeacherDB(user.id);
    return { success: true, data: classes };
  } catch (error) {
    console.error(error);
    return { success: false, data: [] };
  }
}

export async function createNewClassAction(formData: FormData) {
  try {
    const user = await requireAuth(['teacher']);
    const payload = {
      course_id: Number(formData.get('course_id')),
      teacher_id: user.id,
      name: formData.get('name') as string,
      academic_year: formData.get('academic_year') as string,
      semester: Number(formData.get('semester')),
      max_students: Number(formData.get('max_students')),
    };

    if (!payload.course_id || !payload.name) {
      return { success: false, message: 'Vui lòng điền đủ thông tin bắt buộc!' };
    }

    await createClassDB(payload);
    return { success: true, message: '🎉 Tạo lớp học thành công!' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    console.error(error);
    return { success: false, message: 'Lỗi hệ thống khi tạo lớp' };
  }
}

export async function removeStudentAction(classId: number, studentId: number) {
  try {
    const user = await requireAuth(['teacher']);
    if (!(await isTeacherOfClass(user.id, classId))) {
      return { success: false, message: 'Bạn không có quyền quản lý lớp này' };
    }
    await removeStudentFromClassDB(classId, studentId);
    return { success: true, message: 'Đã xóa học sinh khỏi lớp!' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: 'Lỗi khi xóa học sinh' };
  }
}

export async function getClassStudentsAction(classId: number) {
  try {
    const user = await requireAuth();
    if (!(await canAccessClass(user, classId))) {
      return { success: false, data: [] };
    }
    const students = await getClassStudentsDB(classId);
    return { success: true, data: students };
  } catch {
    return { success: false, data: [] };
  }
}

export async function addStudentToClassAction(formData: FormData) {
  try {
    const user = await requireAuth(['teacher']);
    const classId = Number(formData.get('class_id'));
    const studentCode = formData.get('student_code') as string;

    if (!studentCode) return { success: false, message: 'Vui lòng nhập mã học sinh' };
    if (!(await isTeacherOfClass(user.id, classId))) {
      return { success: false, message: 'Bạn không có quyền quản lý lớp này' };
    }

    const studentName = await enrollStudentByCodeDB(classId, studentCode.trim().toUpperCase());
    return { success: true, message: `🎉 Đã thêm học sinh ${studentName} vào lớp!` };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: getErrorMessage(error) };
  }
}

export async function getClassMaterialsAction(classId: number) {
  try {
    const user = await requireAuth();
    if (!(await canAccessClass(user, classId))) {
      return { success: false, data: [] };
    }

    const pgDocs = await getClassAndCourseDocumentsDB(classId);
    if (pgDocs.length === 0) return { success: true, data: [] };

    const pgDocIds = pgDocs.map((d) => d.document_id);
    const db = await getMongoDb();
    const mongoDocs = await db
      .collection('document_content')
      .find({ pg_document_id: { $in: pgDocIds } })
      .toArray();

    const mergedDocs = pgDocs.map((pgDoc) => {
      const mongoDoc = mongoDocs.find((m) => m.pg_document_id === pgDoc.document_id);
      return {
        ...pgDoc,
        storage_url: mongoDoc?.storage_url || '#',
      };
    });

    return { success: true, data: mergedDocs };
  } catch (error) {
    console.error(error);
    return { success: false, data: [] };
  }
}

export async function getClassAttendanceAction(classId: number) {
  try {
    const user = await requireAuth();
    if (!(await canAccessClass(user, classId))) {
      return { success: false, data: [] };
    }
    const data = await getAttendanceListDB(classId);
    return { success: true, data };
  } catch (error) {
    console.error(error);
    return { success: false, data: [] };
  }
}

export async function saveBulkAttendanceAction(
  classId: number,
  records: { student_id: number; status: string }[]
) {
  try {
    const user = await requireAuth(['teacher']);
    if (!(await isTeacherOfClass(user.id, classId))) {
      return { success: false, message: 'Bạn không có quyền điểm danh lớp này' };
    }
    await saveBulkAttendanceDB(classId, user.id, records);
    return { success: true, message: '✅ Đã lưu điểm danh thành công!' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    console.error(error);
    return { success: false, message: 'Lỗi hệ thống khi lưu điểm danh' };
  }
}

export async function getAttendanceHistoryAction(classId: number) {
  try {
    const user = await requireAuth();
    if (!(await canAccessClass(user, classId))) {
      return { success: false, data: [] };
    }
    const rawData = await getAttendanceHistoryDB(classId);
    const groupedData: Record<string, typeof rawData> = {};

    rawData.forEach((row) => {
      const dateStr = new Date(row.session_date).toLocaleDateString('vi-VN');
      if (!groupedData[dateStr]) {
        groupedData[dateStr] = [];
      }
      groupedData[dateStr].push(row);
    });

    const formattedData = Object.keys(groupedData).map((date) => ({
      date,
      records: groupedData[date],
    }));

    return { success: true, data: formattedData };
  } catch {
    return { success: false, data: [] };
  }
}
