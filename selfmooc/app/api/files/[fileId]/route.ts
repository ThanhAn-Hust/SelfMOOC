import { NextRequest, NextResponse } from 'next/server';
import { ObjectId, GridFSBucket } from 'mongodb';
import { getMongoDb } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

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
    const user = await getSessionUser();
    if (!user) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const { fileId: fileIdString } = await context.params;
    if (!fileIdString || !ObjectId.isValid(fileIdString)) {
      return new NextResponse('ID File không hợp lệ', { status: 400 });
    }

    const db = await getMongoDb();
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
