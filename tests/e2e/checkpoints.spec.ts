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
