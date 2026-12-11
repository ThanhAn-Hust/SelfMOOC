import { test, expect } from '@playwright/test';
import { injectSessionCookie } from './helpers/auth';

const VIEWPORTS = [
  { name: 'mobile', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 800 },
];

const PUBLIC_ROUTES = ['/login'];
const STUDENT_ROUTES = ['/', '/schedule', '/diary', '/profile'];

test.describe('Responsive Overflow Matrix (375px, 768px, 1280px)', () => {
  for (const vp of VIEWPORTS) {
    for (const route of PUBLIC_ROUTES) {
      test(`${vp.name} (${vp.width}x${vp.height}) ${route} has zero horizontal overflow`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(route);
        await page.waitForLoadState('domcontentloaded');
        const hasOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        expect(hasOverflow).toBe(false);
      });
    }

    for (const route of STUDENT_ROUTES) {
      test(`${vp.name} (${vp.width}x${vp.height}) ${route} has zero horizontal overflow`, async ({
        context,
        page,
      }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await injectSessionCookie(context, {
          id: 1,
          email: 'student@selfmooc.edu',
          name: 'Hoc Sinh Test',
          role: 'student',
        });
        await page.goto(route);
        await page.waitForLoadState('domcontentloaded');
        const hasOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        expect(hasOverflow).toBe(false);
      });
    }
  }
});
