'use server';

import { requireAuth, AuthError } from '@/lib/auth';
import { canAccessClass, isParentOfStudent, isTeacherOfClass } from '@/lib/access';
import { getErrorMessage } from '@/lib/action-result';
import { pgPool } from '@/lib/db';
import {
  addClassScheduleService,
  deleteClassScheduleService,
  getClassScheduleService,
  getMyWeeklyScheduleService,
  updateClassScheduleService,
} from '../services/schedule.service';

async function isTeacherOfSchedule(teacherId: number, scheduleId: number): Promise<boolean> {
  const res = await pgPool.query(
    `SELECT 1
     FROM schedule sc
     JOIN class c ON sc.class_id = c.class_id
     WHERE sc.schedule_id = $1 AND c.teacher_id = $2
     LIMIT 1`,
    [scheduleId, teacherId]
  );
  return (res.rowCount ?? 0) > 0;
}

export async function addClassScheduleAction(classId: number, formData: FormData) {
  try {
    const user = await requireAuth(['teacher']);
    if (!(await isTeacherOfClass(user.id, classId))) {
      return { success: false, message: 'Bạn không có quyền xếp lịch cho lớp này' };
    }

    const dayOfWeek = Number(formData.get('day_of_week'));
    const startTime = formData.get('start_time') as string;
    const endTime = formData.get('end_time') as string;
    const room = formData.get('room') as string;

    await addClassScheduleService(classId, dayOfWeek, startTime, endTime, room);
    return { success: true, message: '✅ Đã thêm lịch học thành công!' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: getErrorMessage(error) };
  }
}

export async function deleteClassScheduleAction(scheduleId: number) {
  try {
    const user = await requireAuth(['teacher']);
    if (!(await isTeacherOfSchedule(user.id, scheduleId))) {
      return { success: false, message: 'Bạn không có quyền xóa lịch học này' };
    }

    await deleteClassScheduleService(scheduleId);
    return { success: true, message: '🗑️ Đã xóa lịch học!' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: getErrorMessage(error) };
  }
}

export async function getClassScheduleAction(classId: number) {
  try {
    const user = await requireAuth();
    if (!(await canAccessClass(user, classId))) {
      return { success: false, data: [] };
    }
    const data = await getClassScheduleService(classId);
    return { success: true, data };
  } catch {
    return { success: false, data: [] };
  }
}

export async function getMyWeeklyScheduleAction(studentId?: number) {
  try {
    const user = await requireAuth();

    if (user.role === 'parent' && studentId) {
      if (!(await isParentOfStudent(user.id, studentId))) {
        return { success: false, data: [] };
      }
    }

    const roleToUse = user.role === 'parent' && studentId ? 'student' : user.role;
    const idToUse = user.role === 'parent' && studentId ? studentId : user.id;

    const data = await getMyWeeklyScheduleService(idToUse, roleToUse);
    return { success: true, data };
  } catch (error) {
    console.error(error);
    return { success: false, data: [] };
  }
}

export async function updateClassScheduleAction(scheduleId: number, formData: FormData) {
  try {
    const user = await requireAuth(['teacher']);
    if (!(await isTeacherOfSchedule(user.id, scheduleId))) {
      return { success: false, message: 'Bạn không có quyền sửa lịch học này' };
    }

    const dayOfWeek = Number(formData.get('day_of_week'));
    const startTime = formData.get('start_time') as string;
    const endTime = formData.get('end_time') as string;
    const room = formData.get('room') as string;

    await updateClassScheduleService(scheduleId, dayOfWeek, startTime, endTime, room);
    return { success: true, message: '✅ Đã cập nhật lịch học thành công!' };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, message: error.message };
    }
    return { success: false, message: getErrorMessage(error) };
  }
}
