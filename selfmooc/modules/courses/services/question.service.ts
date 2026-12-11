import { getCourseQuestionsDB, createQuestionDB, deleteQuestionDB } from '../models/question.model';
import { ObjectId, GridFSBucket, Int32 } from 'mongodb';
import { getMongoDb } from '@/lib/db';
import { validateFileMagicBytes } from '@/lib/file-validation';
import { Readable } from 'stream';

// 1. Lấy câu hỏi (Kết hợp Postgres + Mongo)
export async function getCourseQuestionsService(courseId: number) {
  const pgQuestions = await getCourseQuestionsDB(courseId);
  if (pgQuestions.length === 0) return [];

  const mongoIds = pgQuestions.map(q => new ObjectId(q.mongo_id));
  const db = await getMongoDb();
  
  const mongoQuestions = await db.collection('question_content')
    .find({ _id: { $in: mongoIds } })
    .toArray();

  // 🎯 PHẢI LÀM BƯỚC NÀY: Biến đổi dữ liệu thô từ Mongo thành Plain Object
  const cleanMongoQuestions = mongoQuestions.map(mq => ({
    ...mq,
    _id: mq._id.toString(), // Convert ObjectId sang String
    created_at: mq.created_at?.toISOString(), // Convert Date sang String ISO
    updated_at: mq.updated_at?.toISOString(),
    media: Array.isArray(mq.media)
      ? mq.media.map((m: { type?: string; url?: string; file_id?: { toString(): string } }) => ({
          ...m,
          file_id: m.file_id?.toString(),
        }))
      : undefined,
  }));

  return pgQuestions.map(pgQ => {
    const mongoContent = cleanMongoQuestions.find(m => m._id === pgQ.mongo_id);
    return {
      ...pgQ,
      content: mongoContent || {}
    };
  });
}

// 2. Tạo câu hỏi mới
export async function createQuestionService(
  teacherId: number,
  data: {
    course_id: number;
    question_type: string;
    chapter?: string;
    difficulty?: number;
    text: string;
    options?: Array<{ label: string; text: string; is_correct?: boolean }>;
    correct_answer?: boolean;
    sample_answer?: string;
  },
  imageFile: File | null
) {
  const newMongoId = new ObjectId();
  let createdPgQuestionId: number | null = null;
  let uploadedGridFsId: string | null = null;

  try {
    const newPgQuestion = await createQuestionDB({
      ...data,
      difficulty: Number(data.difficulty) || 1,
      created_by: teacherId,
      mongo_id: newMongoId.toString(),
    });
    createdPgQuestionId = newPgQuestion.question_id;

    const mediaArray = [];
    if (imageFile && imageFile.size > 0) {
      const buffer = Buffer.from(await imageFile.arrayBuffer());
      const validation = validateFileMagicBytes(buffer, [
        'image/png',
        'image/jpeg',
        'image/gif',
        'image/webp',
      ]);
      if (!validation.valid) {
        throw new Error(validation.message || 'Ảnh minh họa không hợp lệ');
      }
      uploadedGridFsId = await uploadFileToMongoGridFS(
        buffer,
        `q-${Date.now()}`,
        validation.detectedType || imageFile.type
      );
      mediaArray.push({
        type: 'image',
        file_id: uploadedGridFsId,
        url: `/api/files/${uploadedGridFsId}`,
      });
    }

    const db = await getMongoDb();
    const contentToInsert: Record<string, unknown> = {
      _id: newMongoId,
      pg_question_id: new Int32(newPgQuestion.question_id),
      question_type: data.question_type,
      text: data.text,
      created_at: new Date(),
      updated_at: new Date(),
    };
    if (mediaArray.length > 0) {
      contentToInsert.media = mediaArray;
    }

    if (data.question_type === 'multiple_choice') {
      contentToInsert.options = data.options;
    } else if (data.question_type === 'true_false') {
      contentToInsert.correct_answer = data.correct_answer;
    } else if (data.question_type === 'essay') {
      contentToInsert.sample_answer = data.sample_answer;
    }

    await db.collection('question_content').insertOne(contentToInsert);

    return JSON.parse(JSON.stringify(newPgQuestion));
  } catch (error: unknown) {
    if (createdPgQuestionId !== null) {
      await deleteQuestionDB(createdPgQuestionId, teacherId).catch(() => {});
    }
    if (uploadedGridFsId && ObjectId.isValid(uploadedGridFsId)) {
      try {
        const db = await getMongoDb();
        const bucket = new GridFSBucket(db, { bucketName: 'course_files' });
        await bucket.delete(new ObjectId(uploadedGridFsId));
      } catch {
        // Best-effort GridFS cleanup
      }
    }
    console.error('Lỗi tạo câu hỏi:', error);
    throw new Error(error instanceof Error ? error.message : 'Lỗi tạo câu hỏi');
  }
}

export async function deleteQuestionService(questionId: number, teacherId: number) {
  // 1. Xóa trong Postgres và lấy ra cái ID của MongoDB
  const mongoIdStr = await deleteQuestionDB(questionId, teacherId);
  
  if (!mongoIdStr) {
    throw new Error('Không thể xóa. Câu hỏi không tồn tại hoặc bạn không có quyền!');
  }

  // 2. Dọn rác bên MongoDB
  try {
    const db = await getMongoDb();
    const mongoId = new ObjectId(mongoIdStr);
    
    // 🎯 2.1 Lấy nội dung câu hỏi ra để KIỂM TRA XEM CÓ FILE/ẢNH KHÔNG
    const questionContent = await db.collection('question_content').findOne({ _id: mongoId });
    
    if (questionContent) {
      // 🎯 2.2 XÓA CÁC FILE ĐÍNH KÈM (GridFS)
      // Giả sử sau này bạn lưu ảnh vào mảng media: [{ type: 'image', file_id: '123...' }]
      if (questionContent.media && questionContent.media.length > 0) {
        const bucket = new GridFSBucket(db, { bucketName: 'course_files' });
        
        for (const item of questionContent.media) {
          if (item.file_id) {
            try {
              // Xóa từng file ảnh/video trong GridFS
              await bucket.delete(new ObjectId(item.file_id));
              console.log(`🗑️ Đã xóa file đính kèm: ${item.file_id}`);
            } catch {
              console.log(`⚠️ Không thể xóa file đính kèm (có thể đã bị xóa trước đó)`);
            }
          }
        }
      }

      // 🎯 2.3 KẾT LIỄU BẢN GHI TRONG MONGODB
      await db.collection('question_content').deleteOne({ _id: mongoId });
      console.log(`🗑️ Đã dọn sạch câu hỏi khỏi MongoDB: ${mongoIdStr}`);
    }
    
    return true;
  } catch (error: unknown) {
    console.error('🔥 Lỗi khi dọn rác MongoDB:', error);
    // Vẫn return true vì Postgres đã xóa thành công (tránh lỗi đứng giao diện)
    return true;
  }
}

async function uploadFileToMongoGridFS(fileBuffer: Buffer, fileName: string, mimeType: string) {
  const db = await getMongoDb();
  const bucket = new GridFSBucket(db, { bucketName: 'course_files' });
  return new Promise<string>((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(fileName, { metadata: { contentType: mimeType } });
    const readableStream = new Readable();
    readableStream.push(fileBuffer);
    readableStream.push(null);
    readableStream.pipe(uploadStream).on('error', reject).on('finish', () => resolve(uploadStream.id.toString()));
  });
}