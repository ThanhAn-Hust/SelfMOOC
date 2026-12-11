import { test, expect } from '@playwright/test';
import { createHmac } from 'crypto';
import { resolveTestJwtSecret } from './helpers/auth';

test.describe('Phòng thi & Bảo mật truy cập (Anti-Cheat & Auth Gate)', () => {
  test('unauthenticated access to assignment room redirects to /login', async ({ page }) => {
    await page.goto('/assignments/1');
    await expect(page).toHaveURL(/\/login/);
  });

  test('unauthenticated access to file streaming API returns 401 and never HTML', async ({
    request,
  }) => {
    const res = await request.get('/api/files/507f1f77bcf86cd799439011');
    expect(res.status()).toBe(401);
    const contentType = res.headers()['content-type'] || '';
    expect(contentType).not.toContain('text/html');
  });

  test('invalid ObjectId on file streaming API returns 401 when unauthenticated', async ({
    request,
  }) => {
    const res = await request.get('/api/files/not-an-object-id');
    expect(res.status()).toBe(401);
  });

  test('signed file URL rejects tampered signature with 401 and never serves HTML', async ({
    request,
  }) => {
    const fileId = '507f1f77bcf86cd799439011';
    const exp = Math.floor(Date.now() / 1000) + 300;
    const validSig = createHmac('sha256', resolveTestJwtSecret())
      .update(`${fileId}:${exp}`)
      .digest('hex');

    const tamperedRes = await request.get(`/api/files/${fileId}?exp=${exp}&sig=${validSig}00`);
    expect(tamperedRes.status()).toBe(401);
    expect(tamperedRes.headers()['content-type'] || '').not.toContain('text/html');
  });
});
