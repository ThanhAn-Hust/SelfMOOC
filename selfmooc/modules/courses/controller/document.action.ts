'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireAuth, AuthError } from '@/lib/auth';
import { canAccessCourse, isTeacherOfCourse } from '@/lib/access';
import { getErrorMessage } from '@/lib/action-result';
import { validateFileMagicBytes } from '@/lib/file-validation';
import {
  getCourseDocumentsService,
  createCourseDocumentService,
  deleteDocumentService,
  uploadFileToMongoGridFS,
} from '../services/document.service';

export async function getCourseDocsAction(courseId: number) {
  try {
    const user = await requireAuth();
    if (!(await canAccessCourse(user, courseId))) {
      return { success: false, data: [] };
    }
    const docs = await getCourseDocumentsService(courseId);
    return { success: true, data: docs };
  } catch {
    return { success: false, data: [] };
  }
}

export async function createCourseDocAction(formData: FormData) {
  try {
    const user = await requireAuth(['teacher']);
    const courseId = Number(formData.get('course_id'));

    if (!(await isTeacherOfCourse(user.id, courseId))) {
      return { success: false, message: 'Bạn không có quyền thêm tài liệu vào khóa học này' };
    }

    const file = formData.get('file') as File;
    if (!file || file.size === 0) {
      return { success: false, message: 'Không tìm thấy file đính kèm hợp lệ' };
    }

    const schema = z.object({
      title: z.string().min(3, 'Tên tài liệu quá ngắn'),
      doc_type: z
        .enum(['lecture', 'exercise', 'reference', 'video', 'other'])
        .refine((val) => !!val, { message: 'Invalid document type' }),
      chapter: z.string().optional(),
      description: z.string().optional(),
      file_ext: z.string().optional(),
      file_size_kb: z.coerce.number().optional(),
    });

    const parsed = schema.safeParse(Object.fromEntries(formData.entries()));
    if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };

    const buffer = Buffer.from(await file.arrayBuffer());
    const validation = validateFileMagicBytes(buffer);
    if (!validation.valid) {
      return { success: false, message: validation.message || 'File không hợp lệ' };
    }

    const gridFsFileId = await uploadFileToMongoGridFS(
      buffer,
      file.name,
      validation.detectedType || file.type
    );

    await createCourseDocumentService(user.id, {
      ...parsed.data,
      course_id: courseId,
      gridfs_file_id: gridFsFileId,
    });

    revalidatePath(`/courses/${courseId}`);
    return { success: true, message: '📄 Đã lưu file thẳng vào Database thành công!' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    console.error(error);
    return { success: false, message: 'Lỗi khi lưu file: ' + getErrorMessage(error) };
  }
}

export async function deleteCourseDocAction(documentId: number, courseId: number) {
  try {
    const user = await requireAuth(['teacher']);
    if (!(await isTeacherOfCourse(user.id, courseId))) {
      return { success: false, message: 'Bạn không có quyền xóa tài liệu của khóa học này' };
    }

    await deleteDocumentService(documentId, user.id);
    revalidatePath(`/courses/${courseId}`);
    return { success: true, message: '🗑️ Đã xóa tài liệu' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: getErrorMessage(error) };
  }
}
