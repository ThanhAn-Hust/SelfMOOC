'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireAuth, AuthError } from '@/lib/auth';
import { isParentOfStudent } from '@/lib/access';
import { getErrorMessage } from '@/lib/action-result';
import {
  getTeacherCoursesService,
  createCourseService,
  togglePublishService,
  getParentChildrenCoursesService,
  updateCourseService,
  deleteCourseService,
  getStudentCoursesService,
  getStudentClassGradesService,
} from '../services/course.service';

export async function getMyCoursesAction() {
  try {
    const user = await requireAuth(['teacher']);
    const courses = await getTeacherCoursesService(user.id);
    return { success: true, data: courses };
  } catch {
    return { success: false, data: [] };
  }
}

export async function createCourseAction(formData: FormData) {
  try {
    const user = await requireAuth(['teacher']);

    const schema = z.object({
      name: z.string().min(5, 'Tên khóa học phải dài ít nhất 5 ký tự'),
      code: z.string().min(3, 'Mã khóa học phải từ 3 ký tự trở lên (VD: TOAN01)'),
      description: z.string().optional(),
      theme_color: z.string().optional(),
      thumbnail_url: z.string().optional(),
    });

    const rawData = Object.fromEntries(formData.entries());
    const parsed = schema.safeParse(rawData);

    if (!parsed.success) {
      return { success: false, message: parsed.error.issues[0].message };
    }

    await createCourseService(user.id, parsed.data);
    revalidatePath('/courses');
    return { success: true, message: '🎉 Khai giảng khóa học mới thành công!' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: getErrorMessage(error) };
  }
}

export async function togglePublishAction(courseId: number, isPublished: boolean) {
  try {
    const user = await requireAuth(['teacher']);
    await togglePublishService(courseId, user.id, isPublished);
    revalidatePath('/courses');
    return {
      success: true,
      message: isPublished ? '👀 Đã mở cho học sinh xem!' : '🙈 Đã ẩn khóa học!',
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: getErrorMessage(error) };
  }
}

export async function getMyChildrenLearningAction() {
  try {
    const user = await requireAuth(['parent']);
    const rawCourses = await getParentChildrenCoursesService(user.id);
    const groupedData: Record<
      number,
      {
        student_id: number;
        student_name: string;
        student_avatar: string | null;
        courses: Array<{
          class_id: number;
          class_name: string;
          course_id: number;
          course_name: string;
          thumbnail_url: string | null;
          theme_color: string | null;
          overall_grade: number | null;
          enrollment_status: string;
        }>;
      }
    > = {};

    rawCourses.forEach((row) => {
      if (!groupedData[row.student_id]) {
        groupedData[row.student_id] = {
          student_id: row.student_id,
          student_name: row.student_name,
          student_avatar: row.student_avatar,
          courses: [],
        };
      }

      if (row.class_id) {
        groupedData[row.student_id].courses.push({
          class_id: row.class_id,
          class_name: row.class_name,
          course_id: row.course_id,
          course_name: row.course_name,
          thumbnail_url: row.thumbnail_url,
          theme_color: row.theme_color,
          overall_grade: row.overall_grade,
          enrollment_status: row.enrollment_status,
        });
      }
    });

    return { success: true, data: Object.values(groupedData) };
  } catch {
    return { success: false, data: [] };
  }
}

export async function updateCourseAction(formData: FormData) {
  try {
    const user = await requireAuth(['teacher']);
    const courseId = Number(formData.get('course_id'));

    const schema = z.object({
      name: z.string().min(5, 'Tên môn học phải dài ít nhất 5 ký tự'),
      code: z.string().min(3, 'Mã môn học phải từ 3 ký tự trở lên'),
      description: z.string().optional(),
      theme_color: z.string().optional(),
      thumbnail_url: z.string().optional(),
    });

    const parsed = schema.safeParse(Object.fromEntries(formData.entries()));
    if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };

    await updateCourseService(courseId, user.id, parsed.data);
    revalidatePath('/courses');
    return { success: true, message: '✅ Đã lưu thay đổi!' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: getErrorMessage(error) };
  }
}

export async function deleteCourseAction(courseId: number) {
  try {
    const user = await requireAuth(['teacher']);
    await deleteCourseService(courseId, user.id);
    revalidatePath('/courses');
    return { success: true, message: '🗑️ Đã xóa môn học!' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: getErrorMessage(error) };
  }
}

export async function getMyLearningAction() {
  try {
    const user = await requireAuth(['student']);
    const courses = await getStudentCoursesService(user.id);
    return { success: true, data: courses };
  } catch (error) {
    console.error(error);
    return { success: false, data: [] };
  }
}

export async function getStudentClassGradesAction(studentId: number, classId: number) {
  try {
    const user = await requireAuth(['parent']);
    if (!(await isParentOfStudent(user.id, studentId))) {
      return { success: false, data: [] };
    }

    const grades = await getStudentClassGradesService(studentId, classId);
    return { success: true, data: grades };
  } catch (error) {
    console.error(error);
    return { success: false, data: [] };
  }
}
