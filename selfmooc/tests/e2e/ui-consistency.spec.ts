import { test, expect } from '@playwright/test';

test.describe('Paper & Chalkboard Design System', () => {
  test('Login page renders role tabs and clean form controls', async ({ page }) => {
    await page.goto('/login');

    const roleButtons = page.locator('button');
    await expect(roleButtons.first()).toBeVisible();

    const studentRole = page.locator('text=Học sinh');
    await expect(studentRole.first()).toBeVisible();
  });

  test('Primary submit button uses locked Paper & Chalkboard radius and brand color', async ({
    page,
  }) => {
    await page.goto('/login');

    const submitBtn = page.locator('button[type="submit"]');
    await expect(submitBtn).toBeVisible();

    const classNames = (await submitBtn.getAttribute('class')) || '';
    expect(classNames).toContain('rounded-[var(--radius-md)]');
    expect(classNames).toContain('bg-[var(--brand-primary)]');
  });
});
