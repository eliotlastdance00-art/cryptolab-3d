import { expect, test } from '@playwright/test';

test('Proof-of-Work lab: mine, break the chain, run the experiment', async ({ page }) => {
  await page.goto('/#/lab/proof-of-work');
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.locator('.point-label').getByText('nyşana: 16 nol bit')).toBeVisible();

  await page.getByLabel('Kynlyk', { exact: true }).fill('10');
  await page.getByText('▶ Mining başlat').click();
  await expect(page.getByTestId('result')).toContainText('✓ Tapyldy', { timeout: 15_000 });

  await page.getByRole('tab', { name: 'Zynjyr' }).click();
  await expect(page.getByTestId('result')).toHaveText('✓ Zynjyr dogry');
  await page.getByLabel('Blok 2', { exact: true }).fill('Galp geleşik');
  await expect(page.getByTestId('result')).toHaveText('✗ 2 blok döwük');
  await page.getByText('Blok #2-i gaýtadan mine et').click();
  await expect(page.getByTestId('result')).toHaveText('✗ 1 blok döwük');

  await page.getByRole('tab', { name: 'Ähtimallyk' }).click();
  await page.getByText('300 blok mine et').click();
  await expect(page.getByTestId('result')).toContainText('nazaryýet 64');
  await page.locator('.chart rect').nth(2).hover({ force: true });
  await expect(page.getByTestId('histogram-readout')).toContainText('synanyşyk');
});
