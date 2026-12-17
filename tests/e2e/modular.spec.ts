import { expect, test } from '@playwright/test';

test('modular arithmetic lab: reduce, power stepping, inverse, completion', async ({ page }) => {
  await page.goto('/#/lab/modular-arithmetic');
  await expect(page.locator('canvas')).toBeVisible();
  // Regression: the first drei <Html> label used to render empty.
  await expect(page.locator('.clock-label').getByText('0', { exact: true })).toBeVisible();
  await expect(page.getByTestId('result')).toHaveText('17 = 1 · 12 + 5');

  await page.getByRole('tab', { name: 'bᵉ mod n' }).click();
  await page.getByText('Ahyry').click();
  await expect(page.getByText('8 / 8')).toBeVisible();

  await page.getByRole('tab', { name: 'a⁻¹ mod n' }).click();
  await expect(page.getByTestId('result')).toContainText('5⁻¹ ≡ 5');

  await page.getByRole('button', { name: 'Tamamladym' }).click();
  await page.goto('/');
  const cards = page.getByTestId('lab-card');
  await expect(cards.first()).toBeVisible();
  await expect(page.getByTestId('progress')).toContainText(`1/${await cards.count()} `);
});
