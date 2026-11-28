import { test, expect } from '@playwright/test';

test('opens public catalog for a guest', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/ReMarket|Expo/);
  await expect(page.getByPlaceholder('Tìm kiếm sản phẩm, danh mục...')).toBeVisible();
});

test('supports refresh on deep link', async ({ page }) => {
  await page.goto('/auth/sign-in');
  await expect(page).toHaveURL(/auth\/sign-in/);
  await expect(page.locator('body')).toContainText(/Welcome back|Sign In/i);
});

test('keeps global tabs on listing details and hides them on auth routes', async ({ page }) => {
  await page.goto('/listing/not-found', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('tab', { name: 'Trang chủ' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Mục yêu thích' })).toBeVisible();

  await page.goto('/auth/sign-in', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('tab', { name: 'Trang chủ' })).toBeHidden();
});
