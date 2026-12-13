import { expect, test } from '@playwright/test';

test('switches the interface language and remembers it after a reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'tk');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Blokçeýniň matematikasyny 3D-de görüň',
  );

  await page.getByRole('button', { name: /English/ }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'See the maths of blockchains in 3D',
  );

  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'See the maths of blockchains in 3D',
  );
  await expect(page.getByRole('button', { name: /English/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('the header with the language switch fits a 320 px screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await expect(page.getByRole('group', { name: 'Dil' })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
