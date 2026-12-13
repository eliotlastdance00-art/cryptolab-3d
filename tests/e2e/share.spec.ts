import { expect, test } from '@playwright/test';

test('a copied link reopens the lab in the same state', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#/lab/elliptic-curves');
  await page.getByRole('tab', { name: 'k·P' }).click();
  await page.getByLabel('k', { exact: true }).fill('13');
  await page.getByRole('button', { name: 'Başyna' }).click();
  await page.getByRole('button', { name: 'Indiki ädim' }).click();

  await page.getByRole('button', { name: '🔗 Linki göçür' }).click();
  await expect(page.getByRole('button', { name: '✓ Link göçürildi' })).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toContain('#/lab/elliptic-curves?s=');

  const other = await context.newPage();
  await other.goto(link);
  await expect(other.getByRole('tab', { name: 'k·P' })).toHaveAttribute('aria-selected', 'true');
  await expect(other.getByTestId('result')).toHaveText(/^13·G = /);
  await expect(other.getByText('2 / 8')).toBeVisible(); // same step of the walkthrough
});

test('a broken link falls back to defaults with a message', async ({ page }) => {
  await page.goto('/#/lab/hashing?s=bm9wZQ');
  await expect(page.getByRole('status')).toContainText('adaty sazlamalar');
  await expect(page.getByLabel('Habar A')).toHaveValue('Salam, blokçeýn!');
});
