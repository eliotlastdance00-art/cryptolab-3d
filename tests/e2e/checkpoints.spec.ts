import { expect, test } from '@playwright/test';

test('checkpoints: predict, lock, reveal, and persist across reloads', async ({ page }) => {
  await page.goto('/#/lab/proof-of-work');
  const panel = page.getByRole('region', { name: 'Öňünden çakla, soň barla' });
  await expect(panel.getByTestId('checkpoint-summary')).toHaveText('0 / 2 jogap berildi · 0 dogry');

  const target = panel.locator('li').filter({ hasText: '0x17021709' });
  await target.getByLabel('Ýok').check();
  await target.getByRole('button', { name: 'Jogaby berkit' }).click();
  await expect(target.getByText('✓ Dogry')).toBeVisible();
  await expect(target.getByText(/218 > 217/)).toBeVisible();

  await page.reload();
  await expect(panel.getByTestId('checkpoint-summary')).toHaveText('1 / 2 jogap berildi · 1 dogry');
  await expect(target.getByRole('button', { name: 'Jogaby berkit' })).toHaveCount(0);
});

test('checkpoints follow the interface language', async ({ page }) => {
  await page.goto('/#/lab/post-quantum');
  await page.getByRole('button', { name: /English/ }).click();
  const basis = page.locator('.checkpoint').filter({ hasText: 'The same lattice has two bases' });
  await basis.getByLabel('A short, nearly perpendicular basis').check();
  await basis.getByRole('button', { name: 'Lock in answer' }).click();
  await expect(basis.getByText(/Hadamard ratio 1\.00/)).toBeVisible();
});
