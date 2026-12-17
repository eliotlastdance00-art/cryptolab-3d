import { expect, test, type Page } from '@playwright/test';

const LAB = '/#/lab/counterexample-hunter';
const truth = (page: Page) => page.getByTestId('claim-status');

test('break a claim by hand: n² + n + 41 fails at 40', async ({ page }) => {
  await page.goto(LAB);
  await page.getByRole('button', { name: 'Tassyklama 2' }).click();
  await page.getByRole('radio', { name: 'Hawa, hemişe' }).check();
  await page.getByLabel('n =').fill('39');
  await page.getByRole('button', { name: 'Barla', exact: true }).click();
  await expect(page.getByTestId('case')).toContainText('601');
  await expect(truth(page)).toBeHidden();
  await page.getByRole('button', { name: 'n-i bir artdyr' }).click();
  await expect(page.getByTestId('case')).toContainText('41 · 41');
  await expect(truth(page)).toHaveText('Ýalňyş: n = 40 garşy mysal');
});

test('10 000 checked cases are not a proof: 991n² + 1, in English', async ({ page }) => {
  await page.goto(LAB);
  await page.getByRole('button', { name: /English/ }).click();
  await page.getByRole('button', { name: 'Claim 3' }).click();
  await page.locator('.hunter-steps').getByRole('radio').first().check();
  await page.locator('.hunter-try').getByRole('button').last().click();
  await expect(page.locator('.hunter-try').getByRole('status')).toContainText('10,000');
  await expect(truth(page)).toBeHidden();
  await page.locator('.hunter-conclusion').getByRole('radio').last().check();
  await expect(truth(page)).toContainText('12,055,735,790,331,359,447,442,538,767');
  await page.locator('.hunter-truth').getByRole('button').click();
  await expect(page.getByTestId('case')).toContainText('379,516,400,906,811,930,638,014,896,080²');
});

test('the whole hunt works from the keyboard', async ({ page }) => {
  await page.goto(LAB);
  const first = page.getByRole('radio', { name: 'Hawa, hemişe' });
  await first.focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('n =')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('6');
  await page.keyboard.press('Enter');
  await expect(truth(page)).toHaveText('Ýalňyş: n = 6 garşy mysal');
});

test('fits a 320 px screen, even with a 29-digit number', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(LAB);
  await page.getByRole('button', { name: 'Tassyklama 3' }).click();
  await page.getByRole('radio', { name: 'Bilemok' }).check();
  await page.getByLabel('n =').fill('12055735790331359447442538767');
  await page.getByRole('button', { name: 'Barla', exact: true }).click();
  await expect(truth(page)).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
