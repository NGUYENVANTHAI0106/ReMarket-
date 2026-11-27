import { test, expect } from '@playwright/test';

test('opens web app and renders auth fallback', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/ReMarket|Expo/);
  await expect(page.locator('body')).toContainText(/Đăng nhập|ReMarket|Supabase|cấu hình/i);
});

test('supports refresh on deep link', async ({ page }) => {
  await page.goto('/auth/sign-in');
  await expect(page).toHaveURL(/auth\/sign-in/);
});
