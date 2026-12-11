import { ObjectId } from 'mongodb';
import { getMongoDb, pgPool } from '@/lib/db';
import { getParentsByClassDB } from '../models/chat.model';

export interface ChatContact {
  contact_id: number;
  contact_name: string;
  student_id: number;
  student_name: string;
  sub_info: string;
}

export async function getClassParentsService(classId: number) {
  return getParentsByClassDB(classId);
}

export async function getTeacherChatListService(tId: number): Promise<ChatContact[]> {
  const query = `
    SELECT 
      p.parent_id AS contact_id,
      p.name AS contact_name,
      MIN(s.student_id) AS student_id,
      STRING_AGG(DISTINCT s.name, ', ') AS student_name,
      STRING_AGG(DISTINCT s.name, ', ') AS sub_info
    FROM teacher t
    JOIN class c ON t.teacher_id = c.teacher_id
    JOIN enrollment e ON c.class_id = e.class_id
    JOIN student s ON e.student_id = s.student_id
    JOIN parent_student ps ON s.student_id = ps.student_id
    JOIN parent p ON ps.parent_id = p.parent_id
    WHERE t.teacher_id = $1
    GROUP BY p.parent_id, p.name
  `;
  const res = await pgPool.query<ChatContact>(query, [tId]);
  return res.rows;
}

export async function getParentChatListService(parentId: number): Promise<ChatContact[]> {
  const query = `
    SELECT 
      t.teacher_id AS contact_id,
      t.name AS contact_name,
      MIN(s.student_id) AS student_id,
      STRING_AGG(DISTINCT s.name, ', ') AS student_name,
      STRING_AGG(DISTINCT c.name, ', ') AS sub_info
    FROM parent_student ps
    JOIN student s ON ps.student_id = s.student_id
    JOIN enrollment e ON s.student_id = e.student_id
    JOIN class c ON e.class_id = c.class_id
    JOIN teacher t ON c.teacher_id = t.teacher_id
    WHERE ps.parent_id = $1
    GROUP BY t.teacher_id, t.name
  `;
  const res = await pgPool.query<ChatContact>(query, [parentId]);
  return res.rows;
}

export async function startConversationService(tId: number, pId: number, sId: number) {
  const db = await getMongoDb();
  const filter = {
    pg_teacher_id: Number(tId),
    pg_parent_id: Number(pId),
    pg_student_id: Number(sId),
  };

  const conversation = await db.collection('parent_teacher_conversations').findOne(filter);
  if (!conversation) {
    const res = await db.collection('parent_teacher_conversations').insertOne({
      ...filter,
      last_message: '',
      updated_at: new Date(),
    });
    return res.insertedId.toString();
  }

  return conversation._id.toString();
}

export async function getMessageHistoryService(conversationId: string) {
  const db = await getMongoDb();
  const messages = await db
    .collection('parent_teacher_messages')
    .find({ conversation_id: new ObjectId(conversationId) })
    .sort({ created_at: 1 })
    .toArray();

  return messages.map((msg) => ({
    ...msg,
    _id: msg._id.toString(),
    conversation_id: msg.conversation_id.toString(),
    created_at: msg.created_at.toISOString(),
  }));
}

export async function sendChatMessageService(data: {
  tId: number;
  pId: number;
  sId: number;
  content: string;
  senderRole: 'teacher' | 'parent';
}) {
  const db = await getMongoDb();
  const convIdStr = await startConversationService(data.tId, data.pId, data.sId);
  const convId = new ObjectId(convIdStr);

  const senderId = data.senderRole === 'teacher' ? data.tId : data.pId;

  const newMessage = {
    conversation_id: convId,
    sender_id: Number(senderId),
    sender_role: data.senderRole,
    content: data.content.trim(),
    created_at: new Date(),
  };

  const result = await db.collection('parent_teacher_messages').insertOne(newMessage);

  await db
    .collection('parent_teacher_conversations')
    .updateOne(
      { _id: convId },
      { $set: { last_message: data.content.trim(), updated_at: new Date() } }
    );

  return {
    ...newMessage,
    _id: result.insertedId.toString(),
    conversation_id: convIdStr,
    created_at: newMessage.created_at.toISOString(),
  };
}
