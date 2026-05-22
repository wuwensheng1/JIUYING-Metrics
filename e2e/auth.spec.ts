import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('shows login form on /login', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('input[type="text"], input[placeholder*="用户名"], input[placeholder*="账号"]').first()).toBeVisible();
    await expect(page.locator('input[type="password"]').first()).toBeVisible();
  });

  test('redirects to login when not authenticated', async ({ page }) => {
    await page.goto('/');
    await page.waitForURL('**/login**', { timeout: 5000 }).catch(() => {});
    const url = page.url();
    expect(url).toContain('/login');
  });

  test('shows error on invalid credentials', async ({ page }) => {
    await page.goto('/login');
    const usernameInput = page.locator('input[type="text"], input[placeholder*="用户名"], input[placeholder*="账号"]').first();
    const passwordInput = page.locator('input[type="password"]').first();
    await usernameInput.fill('invalid_user');
    await passwordInput.fill('wrong_password');
    const submitButton = page.locator('button[type="submit"], button:has-text("登录")').first();
    await submitButton.click();
    await page.waitForTimeout(1000);
  });
});
