import { expect, test } from '@playwright/test';

test('stopping the search really ends the Web Workers', async ({ page }) => {
  await page.goto('/#/story/genesis?scene=mine');
  await page.getByRole('radio', { name: /Noldan/ }).check();
  await page.getByRole('button', { name: 'Mining başlat' }).click();
  await expect.poll(() => page.workers().length).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Sakla' }).click();
  await expect.poll(() => page.workers().length).toBe(0);

  // A stopped search leaves the engine ready for the next one.
  await page
    .getByRole('radio', { name: /1 million/ })
    .last()
    .check();
  await page.getByRole('button', { name: 'Mining başlat' }).click();
  await expect(page.getByRole('button', { name: '✓ Blok tapyldy' })).toBeVisible({
    timeout: 60_000,
  });
});

test('a worker that cannot load ends in a message and a working retry', async ({
  context,
  page,
}) => {
  await context.route(/compute\.worker/, (route) => route.abort());
  await page.goto('/#/lab/proof-of-work');
  await page.getByRole('tab', { name: 'Ähtimallyk' }).click();
  await page.getByText('300 blok mine et').click();
  await expect(page.getByRole('alert')).toHaveText('Hasaplaýyş başa barmady. Täzeden synap görüň.');

  await context.unroute(/compute\.worker/);
  await page.getByText('300 blok mine et').click();
  await expect(page.getByTestId('result')).toContainText('nazaryýet 64');
  await expect(page.getByRole('alert')).toBeHidden();
  expect(page.workers()).toHaveLength(1);
});
