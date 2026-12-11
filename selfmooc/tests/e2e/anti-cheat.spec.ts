import { test, expect } from '@playwright/test';

test.describe('Phòng thi & Bảo mật truy cập (Anti-Cheat & Auth Gate)', () => {
  test('unauthenticated access to assignment room redirects to /login', async ({ page }) => {
    await page.goto('/assignments/1');
    await expect(page).toHaveURL(/\/login/);
  });

  test('unauthenticated access to file streaming API returns 401', async ({ request }) => {
    const res = await request.get('/api/files/507f1f77bcf86cd799439011');
    expect(res.status()).toBe(401);
  });

  test('invalid ObjectId on file streaming API returns 401 when unauthenticated', async ({
    request,
  }) => {
    const res = await request.get('/api/files/not-an-object-id');
    expect(res.status()).toBe(401);
  });
});
