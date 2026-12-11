'use server';

import { revalidatePath } from 'next/cache';
import { requireAuth, AuthError } from '@/lib/auth';
import { isTeacherOfCourse } from '@/lib/access';
import { getErrorMessage } from '@/lib/action-result';
import {
  getCourseQuestionsService,
  createQuestionService,
  deleteQuestionService,
} from '../services/question.service';

export async function getCourseQuestionsAction(courseId: number) {
  try {
    const user = await requireAuth(['teacher']);
    if (!(await isTeacherOfCourse(user.id, courseId))) {
      return { success: false, data: [] };
    }
    const questions = await getCourseQuestionsService(courseId);
    return { success: true, data: questions };
  } catch {
    return { success: false, data: [] };
  }
}

export async function createQuestionAction(formData: FormData) {
  try {
    const user = await requireAuth(['teacher']);
    const courseId = Number(formData.get('course_id'));

    if (!(await isTeacherOfCourse(user.id, courseId))) {
      return { success: false, message: 'Bạn không có quyền thêm câu hỏi vào khóa học này' };
    }

    const payloadString = formData.get('payload') as string;
    if (!payloadString) return { success: false, message: 'Dữ liệu câu hỏi bị rỗng' };
    const imageFile = formData.get('image') as File | null;

    const questionData = JSON.parse(payloadString);
    await createQuestionService(
      user.id,
      {
        ...questionData,
        course_id: courseId,
      },
      imageFile
    );

    revalidatePath(`/courses/${courseId}`);
    return { success: true, message: '✅ Đã thêm câu hỏi vào ngân hàng!' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    console.error(error);
    return { success: false, message: 'Lỗi khi lưu câu hỏi: ' + getErrorMessage(error) };
  }
}

export async function deleteQuestionAction(questionId: number, courseId: number) {
  try {
    const user = await requireAuth(['teacher']);
    if (!(await isTeacherOfCourse(user.id, courseId))) {
      return { success: false, message: 'Bạn không có quyền xóa câu hỏi của khóa học này' };
    }

    await deleteQuestionService(questionId, user.id);
    revalidatePath(`/courses/${courseId}`);
    return { success: true, message: '🗑️ Đã xóa câu hỏi' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: getErrorMessage(error) };
  }
}
