import { expect, test } from '@playwright/test';

test('Merkle lab: tamper detection and inclusion proof', async ({ page }) => {
  await page.goto('/#/lab/merkle-tree');
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.locator('.tree-label').getByText('kök')).toBeVisible();
  await expect(page.getByTestId('result')).toHaveText('✓ Kök gabat gelýär');

  await page.getByLabel('Geleşik 2').fill('Merdan → Leýli: 200 BTC');
  await expect(page.getByTestId('result')).toContainText('4 düwün üýtgedi');

  await page.getByRole('tab', { name: 'Subutnama' }).click();
  await page.getByLabel('Geleşik 2').focus();
  await expect(page.getByTestId('result')).toContainText('✗');

  await page.getByRole('tab', { name: 'Üýtgetmek' }).click();
  await page.getByText('Täze köki çap et').click();
  await page.getByRole('tab', { name: 'Subutnama' }).click();
  await expect(page.getByTestId('result')).toContainText('✓');
});
