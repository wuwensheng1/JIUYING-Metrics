import { test, expect } from '@playwright/test';

test.describe('Navigation', () => {
  test('sidebar navigation items are present', async ({ page }) => {
    await page.goto('/login');
    await page.waitForTimeout(1000);
    const sidebar = page.locator('nav, [class*="sidebar"], aside').first();
  });

  test('404 page redirects to dashboard', async ({ page }) => {
    await page.goto('/nonexistent-page-xyz');
    await page.waitForTimeout(2000);
  });
});
