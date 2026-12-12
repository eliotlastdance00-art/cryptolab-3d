import { expect, test } from '@playwright/test';

test('elliptic curve lab: addition, torus/flat views, scalar and ECDSA', async ({ page }) => {
  await page.goto('/#/lab/elliptic-curves');
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByTestId('result')).toHaveText('(5, 1) + (6, 3) = (10, 6)');
  await expect(page.locator('.point-label').getByText('R = P + Q')).toBeVisible();

  await page.getByText('Tekiz 𝔽ₚ × 𝔽ₚ').click();
  await page.getByRole('tab', { name: 'k·P' }).click();
  await page.getByLabel('k', { exact: true }).fill('19');
  await expect(page.getByTestId('result')).toHaveText('19·G = 𝒪');

  await page.getByRole('tab', { name: 'ECDSA' }).click();
  await expect(page.getByTestId('result')).toContainText('✓ dogry');
  await page.getByLabel('Barlanýan habar').fill('başga habar');
  await expect(page.getByTestId('result')).toContainText('✗ nädogry');
});
