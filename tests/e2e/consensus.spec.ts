import { expect, test } from '@playwright/test';

test('Consensus lab: race an attacker, then check the probabilities', async ({ page }) => {
  await page.goto('/#/lab/consensus');
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByTestId('honest-label')).toHaveText('dogruçyl: 0');
  await expect(page.getByTestId('result')).toHaveText('Satyjy garaşýar: 0/2 tassyklama');

  await page.getByText('+1 blok').click();
  await page.getByText('+1 blok').click();
  const labels =
    (await page.getByTestId('honest-label').innerText()) +
    (await page.getByTestId('attacker-label').innerText());
  expect(labels).toMatch(/dogruçyl: \d+hüjümçi: \d+/);

  await page.getByText('▶ Hüjüme başla').click();
  await expect(page.getByText('↻ Täze hüjüm')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('tally')).toHaveText(/1 ýeňiş \/ 0 ýeňliş|0 ýeňiş \/ 1 ýeňliş/);

  await page.getByRole('tab', { name: 'Ähtimallyk' }).click();
  await page.getByLabel('Tassyklama', { exact: true }).fill('6');
  await page.getByLabel('Hüjümçiniň paýy', { exact: true }).fill('0.1');
  await expect(page.getByTestId('exact')).toHaveText(/·10⁻⁴/);
  await page.locator('rect[data-z="12"]').hover({ force: true });
  await expect(page.getByTestId('attack-readout')).toContainText('z = 12');
  await page.getByText('2000 hüjümi simulirle').click();
  await expect(page.getByTestId('result')).toContainText('/2000');
});
