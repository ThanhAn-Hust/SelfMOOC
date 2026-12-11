'use server';

import { ObjectId } from 'mongodb';
import { getMongoDb } from '@/lib/db';
import { getSessionUser, requireAuth } from '@/lib/auth';

export async function getMyNotificationsAction(options?: { limit?: number; offset?: number }) {
  const user = await getSessionUser();
  if (!user) return { success: false, data: [] };

  const limit = Math.min(Math.max(1, options?.limit ?? 20), 100);
  const offset = Math.max(0, options?.offset ?? 0);

  const db = await getMongoDb();
  const notifs = await db
    .collection('notification')
    .find({ recipient_id: user.id, recipient_type: user.role })
    .sort({ created_at: -1 })
    .skip(offset)
    .limit(limit)
    .toArray();

  return {
    success: true,
    data: notifs.map((n) => ({
      ...n,
      _id: n._id.toString(),
      created_at: n.created_at ? new Date(n.created_at).toISOString() : undefined,
    })),
  };
}

export async function markAsReadAction(notifId: string) {
  try {
    const user = await requireAuth();
    if (!ObjectId.isValid(notifId)) {
      return { success: false, message: 'ID thông báo không hợp lệ' };
    }

    const db = await getMongoDb();
    const result = await db.collection('notification').updateOne(
      {
        _id: new ObjectId(notifId),
        recipient_id: user.id,
        recipient_type: user.role,
      },
      { $set: { is_read: true } }
    );

    if (result.matchedCount > 0) {
      return { success: true };
    }
    return { success: false, message: 'Không tìm thấy thông báo' };
  } catch (error) {
    console.error('Lỗi cập nhật thông báo:', error);
    return { success: false };
  }
}
