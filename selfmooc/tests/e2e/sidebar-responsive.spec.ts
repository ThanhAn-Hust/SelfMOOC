import { test, expect } from '@playwright/test';
import { injectSessionCookie } from './helpers/auth';

test.describe('Auth Guard, Sidebar Drawer & Notification Dropdown', () => {
  test('unauthenticated requests to protected routes redirect to /login', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/courses');
    await expect(page).toHaveURL(/\/login/);
  });

  test('forged unsigned base64 session cookie is rejected and redirects to /login', async ({
    context,
    page,
  }) => {
    const fakeHeader = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString(
      'base64url'
    );
    const fakePayload = Buffer.from(
      JSON.stringify({ id: 1, role: 'teacher', name: 'Forged' })
    ).toString('base64url');
    await context.addCookies([
      {
        name: 'session',
        value: `${fakeHeader}.${fakePayload}.forged_signature`,
        url: 'http://localhost:3000',
        httpOnly: true,
        sameSite: 'Lax',
      },
    ]);

    await page.goto('/');
    await expect(page).toHaveURL(/\/login/);
  });

  test('mobile sidebar drawer toggles open and closed and notification dropdown fits viewport', async ({
    context,
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await injectSessionCookie(context, {
      id: 1,
      email: 'student@selfmooc.edu',
      name: 'Hoc Sinh Test',
      role: 'student',
    });

    await page.goto('/login');
    await page.waitForLoadState('domcontentloaded');

    // Navigate to a dashboard route that renders the shell even if DB is offline
    await page.goto('/diary');
    await page.waitForLoadState('domcontentloaded');

    const toggleBtn = page.getByTestId('sidebar-toggle-btn');
    await expect(toggleBtn).toBeVisible();
    await toggleBtn.click();

    const sidebar = page.getByTestId('main-sidebar');
    await page.waitForTimeout(350);
    const openBox = await sidebar.boundingBox();
    expect(openBox).not.toBeNull();
    expect(openBox!.x).toBeGreaterThanOrEqual(0);

    const backdrop = page.getByTestId('sidebar-backdrop');
    await backdrop.click({ position: { x: 320, y: 200 } });
    await page.waitForTimeout(350);
    const closedBox = await sidebar.boundingBox();
    expect(closedBox).not.toBeNull();
    expect(closedBox!.x).toBeLessThan(0);

    const bellBtn = page.getByTestId('notification-bell-btn');
    await bellBtn.click();
    const dropdown = page.getByTestId('notification-dropdown');
    await expect(dropdown).toBeVisible();
    const dropBox = await dropdown.boundingBox();
    expect(dropBox).not.toBeNull();
    expect(dropBox!.x).toBeGreaterThanOrEqual(0);
    expect(dropBox!.x + dropBox!.width).toBeLessThanOrEqual(375);
  });
});
