import { expect, test } from '@playwright/test';

test('SHA-256 lab: avalanche, rounds and WebCrypto cross-check', async ({ page }) => {
  await page.goto('/#/lab/hashing');
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.locator('.clock-label').getByText('a', { exact: true })).toBeVisible();
  await expect(page.getByTestId('verify')).toContainText('gabat gelýär');

  await page.getByLabel('Habar A').fill('abc');
  await page.getByLabel('Habar B').fill('abc');
  await expect(page.getByTestId('result')).toHaveText('0 / 256 bit üýtgedi (0%)');

  await page.getByText(/soňky harpy üýtgedilen/).click();
  await expect(page.getByLabel('Habar B')).toHaveValue('abd');
  await expect(page.getByTestId('result')).not.toContainText('0 / 256');

  await page.getByLabel('Raund', { exact: true }).fill('0');
  await expect(page.getByTestId('chart-readout')).toContainText('Raund 0: 0 / 256');

  // Step-through engine: keyboard on the control group, registers follow.
  const steps = page.getByRole('group', { name: 'Raund: ädim-ädim' });
  await steps.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('chart-readout')).toContainText('Raund 1:');
  await expect(page.getByLabel('SHA-256 registrleri')).toContainText('5d6aebcd');
  await page.keyboard.press('End');
  await expect(page.getByText('66 / 66')).toBeVisible();
});
