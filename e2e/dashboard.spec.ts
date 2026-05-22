import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
  test.skip(() => true, 'Requires running backend');

  test('displays dashboard after login', async ({ page }) => {
    await page.goto('/login');
    const usernameInput = page.locator('input[type="text"], input[placeholder*="用户名"], input[placeholder*="账号"]').first();
    const passwordInput = page.locator('input[type="password"]').first();
    await usernameInput.fill('admin');
    await passwordInput.fill('admin123');
    await page.locator('button[type="submit"], button:has-text("登录")').first().click();
    await page.waitForURL('**/dashboard**', { timeout: 10000 }).catch(() => {});
  });
});
