import { createHmac, timingSafeEqual } from 'crypto';
import { getJwtSecret } from '@/modules/auth/utils/auth.util';

export interface StorageProvider {
  getSignedUrl(fileId: string, ttlSeconds?: number): string;
}

export function signFileAccessUrl(fileId: string, ttlSeconds = 300): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = createHmac('sha256', getJwtSecret())
    .update(`${fileId}:${exp}`)
    .digest('hex');
  return `/api/files/${fileId}?exp=${exp}&sig=${sig}`;
}

export function verifyFileAccessSignature(
  fileId: string,
  expParam: string | null,
  sigParam: string | null
): boolean {
  if (!expParam || !sigParam) return false;
  const exp = Number(expParam);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }
  try {
    const expected = Buffer.from(
      createHmac('sha256', getJwtSecret()).update(`${fileId}:${exp}`).digest('hex'),
      'hex'
    );
    const actual = Buffer.from(sigParam, 'hex');
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export const gridFsStorageProvider: StorageProvider = {
  getSignedUrl(fileId: string, ttlSeconds = 300) {
    return signFileAccessUrl(fileId, ttlSeconds);
  },
};
