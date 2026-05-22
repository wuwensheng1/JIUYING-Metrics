import { test, expect } from '@playwright/test';

test.describe('Metric Pages', () => {
  test.skip(() => true, 'Requires running backend');

  test('atomic metric page loads', async ({ page }) => {
    await page.goto('/metric/atomic');
    await page.waitForTimeout(2000);
  });

  test('derived metric page loads', async ({ page }) => {
    await page.goto('/metric/derived');
    await page.waitForTimeout(2000);
  });

  test('metric catalog page loads', async ({ page }) => {
    await page.goto('/metric/catalog');
    await page.waitForTimeout(2000);
  });
});
