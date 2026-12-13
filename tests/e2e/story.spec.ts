import { expect, test } from '@playwright/test';

test('a learner witnesses the genesis block: real SHA-256d in Web Workers', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Ilkinji bloga şaýat boluň/ }).click();
  await expect(page).toHaveURL(/#\/story\/genesis/);
  await page.goto('/#/story/genesis?scene=mine');
  await page.getByRole('button', { name: 'Mining başlat' }).click();
  await expect(page.getByRole('button', { name: '✓ Blok tapyldy' })).toBeVisible({
    timeout: 60_000,
  });
  await page.getByRole('button', { name: 'Indiki sahna' }).click();
  await expect(
    page.getByText('000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f'),
  ).toBeVisible();
});

test('the story fits a 320 px screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/#/story/genesis');
  await expect(page.getByRole('button', { name: 'Haty aç' })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
