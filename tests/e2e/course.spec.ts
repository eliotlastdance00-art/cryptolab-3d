import { expect, test, type Page } from '@playwright/test';

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('a learner follows a section from its start link to the next lesson', async ({ page }) => {
  await page.goto('/');
  const section = page.getByRole('region', { name: 'Kriptografiýa' });
  await expect(section).toContainText('0/8 sapak tamamlandy');
  await section.getByRole('link', { name: /^Şu ýerden başlaň/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Modul arifmetika');
  await page.getByRole('button', { name: 'Tamamladym' }).click();

  const next = page.getByRole('link', { name: /^Indiki sapak/ });
  await next.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('SHA-256');

  await page.goto('/');
  await expect(section).toContainText('1/8 sapak tamamlandy');
  await expect(section.getByRole('link', { name: /^Dowam ediň: SHA-256/ })).toBeVisible();
});

test('the next lesson opens at its top, not where the last one ended', async ({ page }) => {
  // On a phone the page stays long while the next lab loads, so the old position would survive.
  await page.setViewportSize({ width: 390, height: 640 });
  await page.goto('/#/lab/modular-arithmetic');
  await page.getByRole('link', { name: /^Indiki sapak/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('SHA-256');
  await expect(page.locator('.lab-panel')).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('a lab shows what it builds on and stays open without it', async ({ page }) => {
  await page.goto('/#/lab/elliptic-curves');
  await page.getByRole('button', { name: /English/ }).click();
  const needs = page.getByRole('list', { name: 'Builds on:' });
  await expect(needs.getByRole('link')).toHaveText([
    'Modular arithmetic',
    'SHA-256 and the avalanche effect',
  ]);
  await expect(page.locator('.lab-canvas canvas')).toBeVisible();
});

test('course texts fit a 320 px screen in both languages', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ['/', '/#/lab/elliptic-curves', '/#/lab/post-quantum']) {
    await page.goto(path);
    for (const language of [/Türkmen/, /English/]) {
      await page.getByRole('button', { name: language }).click();
      await expect(page.locator('.section-goal, .lesson-next').first()).toBeVisible();
      expect(await overflow(page), `${path} ${language}`).toBe(0);
    }
  }
});
