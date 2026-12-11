export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

export interface FileValidationResult {
  valid: boolean;
  detectedType?: string;
  message?: string;
}

const DANGEROUS_TEXT_PREFIXES = ['<html', '<!doctype', '<svg', '<?xml', '<script'];

export function validateFileMagicBytes(
  buffer: Buffer,
  allowedTypes: readonly string[] = [
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/gif',
    'image/webp',
    'video/mp4',
    'application/vnd.openxmlformats-officedocument',
  ]
): FileValidationResult {
  if (!buffer || buffer.length === 0) {
    return { valid: false, message: 'File rỗng hoặc không hợp lệ.' };
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    return { valid: false, message: 'Kích thước file vượt quá giới hạn 15 MB.' };
  }

  // Reject executable binaries (PE MZ / ELF)
  if (
    (buffer.length >= 2 && buffer[0] === 0x4d && buffer[1] === 0x5a) ||
    (buffer.length >= 4 &&
      buffer[0] === 0x7f &&
      buffer[1] === 0x45 &&
      buffer[2] === 0x4c &&
      buffer[3] === 0x46)
  ) {
    return { valid: false, message: 'Không cho phép tải lên file thực thi.' };
  }

  // Reject HTML/SVG/XML text payloads disguised as documents or images
  const headText = buffer.subarray(0, 64).toString('utf8').trimStart().toLowerCase();
  if (DANGEROUS_TEXT_PREFIXES.some((prefix) => headText.startsWith(prefix))) {
    return { valid: false, message: 'Không cho phép tải lên file HTML/SVG/XML.' };
  }

  let detectedType: string | undefined;

  if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    detectedType = 'application/pdf';
  } else if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    detectedType = 'image/png';
  } else if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    detectedType = 'image/jpeg';
  } else if (
    buffer.subarray(0, 6).toString('ascii') === 'GIF87a' ||
    buffer.subarray(0, 6).toString('ascii') === 'GIF89a'
  ) {
    detectedType = 'image/gif';
  } else if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    detectedType = 'image/webp';
  } else if (buffer.length >= 8 && buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    detectedType = 'video/mp4';
  } else if (
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  ) {
    detectedType = 'application/vnd.openxmlformats-officedocument';
  }

  if (!detectedType || !allowedTypes.includes(detectedType)) {
    return {
      valid: false,
      message: 'Định dạng file không được hỗ trợ hoặc nội dung không khớp phần mở rộng.',
    };
  }

  return { valid: true, detectedType };
}
