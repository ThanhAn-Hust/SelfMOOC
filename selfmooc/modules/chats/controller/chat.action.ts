'use server';

import { z } from 'zod';
import { requireAuth, AuthError } from '@/lib/auth';
import { canTeacherChatWithParent } from '@/lib/access';
import { getErrorMessage } from '@/lib/action-result';
import {
  sendChatMessageService,
  getMessageHistoryService,
  startConversationService,
} from '../services/chat.service';

export async function getChatDetailsAction(tId: number, pId: number, sId: number) {
  try {
    const user = await requireAuth(['teacher', 'parent']);
    const teacherId = user.role === 'teacher' ? user.id : Number(tId);
    const parentId = user.role === 'parent' ? user.id : Number(pId);
    const studentId = Number(sId);

    if (!Number.isInteger(teacherId) || !Number.isInteger(parentId) || !Number.isInteger(studentId)) {
      return { success: false, error: 'Thông tin hội thoại không hợp lệ' };
    }

    const allowed = await canTeacherChatWithParent(teacherId, parentId, studentId);
    if (!allowed) {
      return { success: false, error: 'Bạn không có quyền truy cập cuộc hội thoại này' };
    }

    const convId = await startConversationService(teacherId, parentId, studentId);
    const history = await getMessageHistoryService(convId);
    return { success: true, convId, history };
  } catch (e) {
    if (e instanceof AuthError) {
      return { success: false, error: e.message };
    }
    const msg = getErrorMessage(e);
    console.error('Action Error (GetDetails):', msg);
    return { success: false, error: msg };
  }
}

const sendMessageSchema = z.object({
  tId: z.coerce.number().int().positive(),
  pId: z.coerce.number().int().positive(),
  sId: z.coerce.number().int().positive(),
  content: z.string().trim().min(1).max(4000),
});

export async function sendMessageAction(data: {
  tId: number;
  pId: number;
  sId: number;
  content: string;
  senderRole?: unknown;
  conversationId?: string;
  sender_id?: unknown;
  created_at?: unknown;
}) {
  try {
    const user = await requireAuth(['teacher', 'parent']);
    const parsed = sendMessageSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: 'Nội dung hoặc thông tin tin nhắn không hợp lệ' };
    }

    const teacherId = user.role === 'teacher' ? user.id : parsed.data.tId;
    const parentId = user.role === 'parent' ? user.id : parsed.data.pId;
    const studentId = parsed.data.sId;

    const allowed = await canTeacherChatWithParent(teacherId, parentId, studentId);
    if (!allowed) {
      return { success: false, error: 'Bạn không có quyền gửi tin nhắn trong cuộc hội thoại này' };
    }

    const senderRole = user.role === 'teacher' ? 'teacher' : 'parent';
    const res = await sendChatMessageService({
      tId: teacherId,
      pId: parentId,
      sId: studentId,
      content: parsed.data.content,
      senderRole,
    });
    return { success: true, message: res };
  } catch (e) {
    if (e instanceof AuthError) {
      return { success: false, error: e.message };
    }
    const msg = getErrorMessage(e);
    console.error('Action Error (Send):', msg);
    return { success: false, error: msg };
  }
}
