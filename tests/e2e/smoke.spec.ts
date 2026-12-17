import { expect, test } from '@playwright/test';

test('home page lists all labs and navigates to a lab', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('3D');
  // The catalog grows; the progress line and the cards must agree on its size.
  const cards = page.getByTestId('lab-card');
  await expect(cards.first()).toBeVisible();
  await expect(page.getByTestId('progress')).toContainText(`0/${await cards.count()}`);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'Logika we subut',
    'Sanlar',
    'Şekil we giňişlik',
    'Kriptografiýa',
  ]);
  await cards.first().click();
  await expect(page).toHaveURL(/#\/lab\/counterexample-hunter/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Garşy mysal awçysy');
});

test('unknown route shows not-found page', async ({ page }) => {
  await page.goto('/#/lab/does-not-exist');
  await expect(page.getByText('Sahypa tapylmady')).toBeVisible();
});
