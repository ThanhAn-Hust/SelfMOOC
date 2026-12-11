'use server';

import { revalidatePath } from 'next/cache';
import { requireAuth, AuthError } from '@/lib/auth';
import { getErrorMessage } from '@/lib/action-result';
import { linkChildService, getMyChildrenService } from '../services/family.service';

export async function linkChildAction(formData: FormData) {
  try {
    const user = await requireAuth(['parent']);

    const studentCode = formData.get('student_code') as string;
    const relationship = formData.get('relationship') as string;

    if (!studentCode) return { success: false, message: 'Vui lòng nhập Mã học sinh' };
    if (!['mother', 'father', 'guardian'].includes(relationship)) {
      return { success: false, message: 'Vai trò không hợp lệ' };
    }

    const student = await linkChildService(user.id, studentCode, relationship);
    revalidatePath('/family');
    return { success: true, message: `🎉 Đã nhận bé ${student.name} thành công!` };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: getErrorMessage(error) };
  }
}

export async function getMyChildrenAction() {
  try {
    const user = await requireAuth(['parent']);
    const children = await getMyChildrenService(user.id);
    return { success: true, data: children };
  } catch {
    return { success: false, data: [] };
  }
}
