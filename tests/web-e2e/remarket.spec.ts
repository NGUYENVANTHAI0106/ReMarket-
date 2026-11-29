import { test, expect } from '@playwright/test';

test('opens public catalog for a guest', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/ReMarket|Expo/);
  await expect(page.getByPlaceholder('Tìm đồ cũ…')).toBeVisible();
});

test('validates catalog filters and resets prices', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Bộ lọc' }).click();
  await page.getByRole('textbox', { name: 'Từ', exact: true }).fill('200000');
  await page.getByRole('textbox', { name: 'Đến', exact: true }).fill('100000');
  await page.getByRole('button', { name: 'Áp dụng giá' }).click();
  await expect(page.getByText(/Giá tối đa phải từ giá tối thiểu/)).toBeVisible();
  await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();
  await expect(page.getByRole('textbox', { name: 'Từ', exact: true })).toHaveValue('');
  await expect(page.getByText(/Giá tối đa phải từ giá tối thiểu/)).toBeHidden();
});

test('supports refresh on deep link', async ({ page }) => {
  await page.goto('/auth/sign-in');
  await expect(page).toHaveURL(/auth\/sign-in/);
  await expect(page.locator('body')).toContainText(/Đăng nhập/i);
});

test('keeps global tabs on listing details and hides them on auth routes', async ({ page }) => {
  await page.goto('/listing/not-found', { waitUntil: 'domcontentloaded' });
  if (page.viewportSize()?.width && page.viewportSize()!.width < 1024) {
    await expect(page.getByRole('tab', { name: 'Trang chủ' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Mục yêu thích' })).toBeVisible();
  } else {
    await expect(page.getByRole('tab', { name: 'Trang chủ' })).toBeHidden();
  }

  await page.goto('/auth/sign-in', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('tab', { name: 'Trang chủ' })).toBeHidden();
});
