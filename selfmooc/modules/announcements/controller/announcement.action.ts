'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { ObjectId } from 'mongodb';
import { requireAuth, AuthError } from '@/lib/auth';
import { canAccessClass, isTeacherOfClass } from '@/lib/access';
import { getErrorMessage } from '@/lib/action-result';
import { getMongoDb, pgPool } from '@/lib/db';
import { createClassAnnouncementService, getClassAnnouncementsService } from '../services/announcement.service';
import { getTeacherClassesDB } from '../models/announcement.model';

export async function createAnnouncementAction(classId: number, formData: unknown) {
  try {
    const user = await requireAuth(['teacher']);
    if (!(await isTeacherOfClass(user.id, classId))) {
      return { success: false, message: 'Bạn không phải giảng viên của lớp này' };
    }

    const schema = z.object({
      title: z.string().min(1, 'Tiêu đề không được để trống'),
      body: z.string().min(1, 'Nội dung thông báo không được để trống'),
      is_pinned: z.boolean().optional(),
    });

    const parsed = schema.safeParse(formData);
    if (!parsed.success) {
      return { success: false, message: parsed.error.issues[0].message };
    }

    await createClassAnnouncementService(user.id, classId, parsed.data);
    revalidatePath(`/classes/${classId}`);
    return { success: true, message: '🎉 Đã gửi thông báo đến toàn bộ lớp thành công!' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    console.error('Lỗi khi tạo thông báo:', error);
    return { success: false, message: getErrorMessage(error, 'Lỗi hệ thống khi gửi thông báo') };
  }
}

export async function getAnnouncementsAction(classId: number) {
  try {
    const user = await requireAuth();
    if (!(await canAccessClass(user, classId))) {
      return { success: false, data: [], message: 'Bạn không có quyền xem thông báo lớp này' };
    }

    const rawAnnouncements = await getClassAnnouncementsService(classId);
    const safeData = rawAnnouncements.map((ann) => ({
      ...ann,
      _id: ann._id.toString(),
      created_at: ann.created_at ? new Date(ann.created_at).toISOString() : null,
      updated_at: ann.updated_at ? new Date(ann.updated_at).toISOString() : null,
    }));

    return { success: true, data: safeData };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, data: [], message: error.message };
    }
    console.error(error);
    return { success: false, data: [], message: 'Không thể tải thông báo' };
  }
}

export async function getMyClassesAction() {
  try {
    const user = await requireAuth(['teacher']);
    const classes = await getTeacherClassesDB(user.id);
    return { success: true, data: classes };
  } catch {
    return { success: false, data: [] };
  }
}

export async function getClassDetailAction(classId: number) {
  try {
    const user = await requireAuth();
    if (!(await canAccessClass(user, classId))) {
      return { success: false, data: null };
    }

    const query = `
      SELECT cl.*, c.name as course_name 
      FROM class cl 
      JOIN course c ON cl.course_id = c.course_id 
      WHERE cl.class_id = $1
    `;
    const res = await pgPool.query(query, [classId]);
    return { success: true, data: res.rows[0] ?? null };
  } catch {
    return { success: false, data: null };
  }
}

export async function deleteAnnouncementAction(announcementId: string) {
  try {
    const user = await requireAuth(['teacher']);
    if (!ObjectId.isValid(announcementId)) {
      return { success: false, message: 'ID thông báo không hợp lệ' };
    }

    const db = await getMongoDb();
    const res = await db.collection('class_announcement').deleteOne({
      _id: new ObjectId(announcementId),
      teacher_id: user.id,
    });

    if (res.deletedCount === 0) {
      return { success: false, message: 'Không tìm thấy thông báo hoặc bạn không có quyền xóa' };
    }

    await db.collection('notification').deleteMany({
      'payload.announcement_id': new ObjectId(announcementId),
    });

    return { success: true, message: '🗑️ Đã xóa thông báo thành công!' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: 'Lỗi khi xóa thông báo' };
  }
}

export async function updateAnnouncementAction(announcementId: string, data: unknown) {
  try {
    const user = await requireAuth(['teacher']);
    if (!ObjectId.isValid(announcementId)) {
      return { success: false, message: 'ID thông báo không hợp lệ' };
    }

    const schema = z.object({
      title: z.string().min(1, 'Tiêu đề không được để trống'),
      body: z.string().min(1, 'Nội dung không được để trống'),
      is_pinned: z.boolean().optional(),
    });
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      return { success: false, message: parsed.error.issues[0].message };
    }

    const db = await getMongoDb();
    const res = await db.collection('class_announcement').updateOne(
      { _id: new ObjectId(announcementId), teacher_id: user.id },
      {
        $set: {
          title: parsed.data.title,
          body: parsed.data.body,
          is_pinned: Boolean(parsed.data.is_pinned),
          updated_at: new Date(),
        },
      }
    );

    if (res.matchedCount === 0) {
      return { success: false, message: 'Không tìm thấy thông báo hoặc bạn không có quyền sửa' };
    }

    return { success: true, message: '✅ Đã cập nhật thông báo!' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: 'Lỗi khi cập nhật' };
  }
}
