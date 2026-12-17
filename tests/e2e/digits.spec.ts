import { expect, test } from '@playwright/test';

const LAB = '/#/lab/digits-of-pi';

test('100,000 digits come from a worker, with progress, stop and search', async ({ page }) => {
  await page.goto(LAB);
  await page.getByRole('button', { name: '4. Çaltlandyr' }).click();
  await page.getByRole('radio', { name: /^100\s000$/ }).check();
  await page.getByRole('button', { name: 'Hasapla' }).click();
  await expect(page.getByRole('progressbar')).toBeVisible();

  // The page stays usable while the worker counts.
  await page.getByRole('slider', { name: /Ädim/ }).fill('10');
  await expect(page.getByRole('row', { name: /Machin/ })).toContainText('14');
  await page.locator('.compute-status button').click();
  await expect(page.getByRole('progressbar')).toBeHidden();

  await page.getByRole('button', { name: 'Hasapla' }).click();
  await expect(page.getByTestId('digits')).toContainText('5493624646', { timeout: 90_000 });
  await page.getByRole('button', { name: '6. Açyk sorag' }).click();
  await page.getByRole('textbox').fill('999999');
  await expect(page.getByTestId('found')).toContainText('762-nji');
  expect(page.url()).not.toContain('999999');
});

test('rounding and the cross-check work from the keyboard, in English', async ({ page }) => {
  await page.goto(LAB);
  await page.getByRole('button', { name: /English/ }).click();
  await page.getByRole('button', { name: '3. Break' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('slider').focus();
  await page.keyboard.press('End');
  await expect(page.locator('.lab-panel').getByRole('status')).toContainText('The answer is now 0');
  await page.getByRole('button', { name: '5. Check' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('checkbox').focus();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('check')).toContainText('decimal 528');
});

test('every part fits a 320 px screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(LAB);
  const parts = page.getByRole('navigation', { name: 'Labyň ädimleri' }).getByRole('button');
  await expect(parts).toHaveCount(6);
  for (let i = 0; i < 6; i++) {
    await parts.nth(i).click();
    if (i === 3) {
      await page.getByRole('button', { name: 'Hasapla' }).click();
      await expect(page.getByTestId('digits')).toBeVisible();
    }
    if (i === 4) await page.getByRole('checkbox').check();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `part ${i + 1}`).toBe(0);
  }
});
