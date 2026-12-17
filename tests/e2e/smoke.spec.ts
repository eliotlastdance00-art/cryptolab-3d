import { expect, test } from '@playwright/test';

test('home page lists all labs and navigates to a lab', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('3D');
  await expect(page.getByTestId('lab-card')).toHaveCount(8);
  await page.getByTestId('lab-card').first().click();
  await expect(page).toHaveURL(/#\/lab\/modular-arithmetic/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Modul arifmetika');
});

test('unknown route shows not-found page', async ({ page }) => {
  await page.goto('/#/lab/does-not-exist');
  await expect(page.getByText('Sahypa tapylmady')).toBeVisible();
});
