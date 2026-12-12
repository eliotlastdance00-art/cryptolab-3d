import { expect, test } from '@playwright/test';

test('Post-quantum lab: bases, Babai and LWE', async ({ page }) => {
  await page.goto('/#/lab/post-quantum');
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.locator('.point-label').getByText('b₁')).toBeVisible();
  await expect(page.getByTestId('det')).toHaveText('30');

  await page.getByText('Täze nyşana: iň ýakyn nokady tap').click();
  await expect(page.getByTestId('result')).toContainText('✓ Babai');
  await page.getByRole('button', { name: 'Erbet bazis', exact: true }).click();
  await expect(page.getByTestId('det')).toHaveText('30');
  await page.getByRole('button', { name: 'LLL', exact: true }).click();
  await expect(page.getByTestId('hadamard')).toHaveText(/^0\.9\d\d$|^1\.000$/);

  await page.getByRole('tab', { name: 'LWE' }).click();
  await page.getByText('🔒 Şifrle we aç').click();
  await expect(page.getByTestId('result')).toHaveText('✓ Açyldy: bit 1');
  await expect(page.getByTestId('clock-d')).toBeVisible();
  await page.getByLabel('Ses', { exact: true }).fill('0');
  await page.getByText('Hüjüm: Gauss usuly bilen s-i tap').click();
  await expect(page.getByTestId('attack')).toContainText('sessiz ulgam gowşak');
});
