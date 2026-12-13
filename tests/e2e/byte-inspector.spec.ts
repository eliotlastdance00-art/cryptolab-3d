import { expect, test } from '@playwright/test';

test('byte inspector: genesis header fields, 3D link and explorer order', async ({ page }) => {
  await page.goto('/#/lab/proof-of-work');
  await page.getByRole('tab', { name: 'Sözbaşy' }).click();
  await expect(page.getByTestId('result')).toHaveText('✓ hash ≤ target');

  // Hovering bytes highlights the matching field in the 3D scene.
  await page.getByLabel(/^3\. Merkle kök/).hover();
  await expect(page.locator('.header-tag.is-active')).toContainText('Merkle kök');

  await page.getByRole('button', { name: 'Explorer tertibi' }).click();
  await expect(page.getByLabel(/^3\. Merkle kök: 4a5e1e4b/)).toBeVisible();
});

test('labs fit a 320 px screen (no horizontal scroll)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const overflow = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );

  await page.goto('/#/lab/proof-of-work');
  for (const tab of ['Mining', 'Zynjyr', 'Ähtimallyk', 'Sözbaşy']) {
    await page.getByRole('tab', { name: tab }).click();
    await expect.poll(overflow).toBeLessThanOrEqual(0);
  }
  await expect(page.getByTestId('byte-grid')).toBeVisible();

  await page.goto('/#/lab/elliptic-curves');
  await page.getByRole('tab', { name: 'ECDSA' }).click();
  await expect.poll(overflow).toBeLessThanOrEqual(0);
});
