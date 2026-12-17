import { expect, test } from '@playwright/test';

const LAB = '/#/lab/why-pi-is-constant';

test('π lab: scale, break, and lose π on a real 3D sphere', async ({ page }) => {
  await page.goto(LAB);
  await page.getByRole('radio', { name: 'Üýtgemez' }).check();
  await page.getByRole('button', { name: 'Indiki ädim' }).click();
  await page.getByRole('slider').fill('9');
  await expect(page.getByTestId('ratio')).toHaveText('3,1416');
  await expect(page.locator('.lab-panel').getByRole('status')).toContainText('Çaklamaňyz dogry');

  await page.getByRole('button', { name: '3. Boz' }).click();
  await page.getByRole('radio', { name: 'Tegelek üçburçluk' }).check();
  await expect(page.locator('.lab-panel').getByRole('status')).toContainText('Tapdyňyz!');

  await page.getByRole('button', { name: '6. Sfera' }).click();
  await page.getByRole('radio', { name: /^Sfera/ }).check();
  await page.getByRole('slider').fill('90');
  await expect(page.getByTestId('ratio')).toHaveText('2,0000');
  await expect(page.locator('.surface-scene canvas')).toBeVisible();
});

test('the proof can be built from the keyboard, in English', async ({ page }) => {
  await page.goto(LAB);
  await page.getByRole('button', { name: /English/ }).click();
  await page.getByRole('button', { name: '5. Proof' }).click();
  for (const text of [
    /^Add: A circle of radius r/,
    /^Add: When a figure/,
    /^Add: Each polygon/,
    /^Add: The perimeters/,
    /^Add: The least upper/,
    /^Add: The diameter/,
    /^Add: C\(r\)/,
  ]) {
    await page.getByRole('button', { name: text }).focus();
    await page.keyboard.press('Enter');
  }
  await page.getByRole('button', { name: 'Check the proof' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.proof').getByRole('status')).toContainText('The proof is complete');
});

test('every part of the π lab fits a 320 px screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(LAB);
  const parts = page.getByRole('navigation', { name: 'Labyň ädimleri' }).getByRole('button');
  await expect(parts).toHaveCount(6);
  for (let i = 0; i < 6; i++) {
    await parts.nth(i).click();
    if (i === 4)
      for (let k = 0; k < 3; k++) await page.locator('.proof-pool button').first().click();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `part ${i + 1}`).toBe(0);
  }
});
