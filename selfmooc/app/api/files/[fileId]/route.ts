import { NextRequest, NextResponse } from 'next/server';
import { ObjectId, GridFSBucket } from 'mongodb';
import { getMongoDb, pgPool } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { canAccessCourse } from '@/lib/access';
import { verifyFileAccessSignature } from '@/lib/storage';

const SAFE_INLINE_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'video/mp4',
]);

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId: fileIdString } = await context.params;
    const expParam = request.nextUrl.searchParams.get('exp');
    const sigParam = request.nextUrl.searchParams.get('sig');
    const hasValidSignature =
      Boolean(fileIdString) && verifyFileAccessSignature(fileIdString, expParam, sigParam);

    const user = await getSessionUser();
    if (!user && !hasValidSignature) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    if (!fileIdString || !ObjectId.isValid(fileIdString)) {
      return new NextResponse('ID File không hợp lệ', { status: 400 });
    }

    const db = await getMongoDb();

    if (user && !hasValidSignature) {
      const docMeta = await db.collection('document_content').findOne({
        storage_url: `/api/files/${fileIdString}`,
      });
      if (docMeta?.pg_document_id) {
        const pgDoc = await pgPool.query<{ course_id: number | null }>(
          'SELECT course_id FROM document WHERE document_id = $1 LIMIT 1',
          [docMeta.pg_document_id]
        );
        const courseId = pgDoc.rows[0]?.course_id;
        if (courseId && !(await canAccessCourse(user, courseId))) {
          return new NextResponse('Forbidden', { status: 403 });
        }
      }
    }

    const bucket = new GridFSBucket(db, { bucketName: 'course_files' });
    const fileId = new ObjectId(fileIdString);

    const files = await bucket.find({ _id: fileId }).toArray();
    if (!files.length) {
      return new NextResponse('Không tìm thấy file', { status: 404 });
    }

    const file = files[0];
    const rawContentType =
      typeof file.metadata?.contentType === 'string'
        ? file.metadata.contentType
        : 'application/octet-stream';

    const isDownload = request.nextUrl.searchParams.get('download') === '1';
    const allowInline = !isDownload && SAFE_INLINE_TYPES.has(rawContentType);
    const contentType = allowInline ? rawContentType : 'application/octet-stream';

    const encodedFilename = encodeURIComponent(file.filename);
    const disposition = allowInline
      ? `inline; filename="document"; filename*=UTF-8''${encodedFilename}`
      : `attachment; filename="document"; filename*=UTF-8''${encodedFilename}`;

    const downloadStream = bucket.openDownloadStream(fileId);
    const stream = new ReadableStream({
      start(controller) {
        downloadStream.on('data', (chunk) => controller.enqueue(new Uint8Array(chunk)));
        downloadStream.on('end', () => controller.close());
        downloadStream.on('error', (error) => controller.error(error));
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': disposition,
        'Content-Length': file.length.toString(),
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('Lỗi API stream file:', error);
    return new NextResponse('Lỗi server', { status: 500 });
  }
}
