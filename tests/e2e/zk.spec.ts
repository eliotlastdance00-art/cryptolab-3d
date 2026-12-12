import { expect, test } from '@playwright/test';

test('Zero-knowledge lab: cave rounds and Schnorr identification', async ({ page }) => {
  await page.goto('/#/lab/zero-knowledge');
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.locator('.point-label').getByText('jadyly gapy')).toBeVisible();

  await page.getByText('▶ Bir tapgyr').click();
  await expect(page.getByTestId('result')).toContainText('✓ 1-nji tapgyr');
  await expect(page.getByTestId('victor-call')).toBeVisible();
  await page.getByText('×10 tapgyr').click();
  await expect(page.getByTestId('passed')).toHaveText('11');

  await page.getByRole('button', { name: 'Aldawçy', exact: true }).click();
  for (let i = 0; i < 40; i++) {
    if (await page.getByText('▶ Bir tapgyr').isDisabled()) break;
    await page.getByText('▶ Bir tapgyr').click();
  }
  await expect(page.getByTestId('result')).toContainText('✗ Aldawçy tutuldy');

  await page.getByRole('tab', { name: 'Schnorr' }).click();
  await page.getByRole('button', { name: 'Gizlin sözi bilýär', exact: true }).click();
  await page.getByText('▶ Tapgyr geçir').click();
  await expect(page.getByTestId('result')).toHaveText('✓ Victor kabul etdi');
  await page.getByText('r-i gaýtadan ulan (ýalňyşlyk)').click();
  await expect(page.getByTestId('extracted')).toContainText('= 123');
});
