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

test('a learner overpays themselves and every peer refuses the block', async ({ page }) => {
  await page.goto('/');
  await page.locator('a[href$="/story/new-coins"]').click();
  await expect(page).toHaveURL(/#\/story\/new-coins/);
  await page.goto('/#/story/new-coins?scene=cheat');
  await page.getByRole('button', { name: 'Blogy ulgama iber' }).click();
  await expect(page.getByRole('status')).toContainText(
    'bad-cb-amount: coinbase pays too much (actual=5000000001 vs limit=5000000000)',
  );
  await page.getByRole('button', { name: 'Kod' }).click();
  await expect(page.getByText(/state\.Invalid/)).toBeVisible();
});

test('every scene of chapter 2 fits a 320 px screen, in both layers', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const scene of ['coinbase', 'rule', 'cheat', 'network', 'recap']) {
    await page.goto(`/#/story/new-coins?scene=${scene}`);
    await expect(page.locator('.story-panel')).toBeVisible();
    for (const layer of ['Hekaýa', 'Kod']) {
      await page.getByRole('button', { name: layer, exact: true }).click();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${scene} / ${layer}`).toBe(0);
    }
  }
});

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 900, height: 800 },
  { width: 390, height: 844 },
])
  test(`chapter 2 keeps its 3D labels in the open frame at ${viewport.width} px`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize(viewport);
    for (const scene of ['coinbase', 'rule', 'cheat']) {
      await page.goto(`/#/story/new-coins?scene=${scene}`);
      // The canvas loads lazily: wait for its labels, or the loop below checks nothing.
      await expect(page.locator('.story-tag:visible').first()).toBeVisible();
      const stage = await page.locator('.story-stage').boundingBox();
      const panel = await page.locator('.story-panel').boundingBox();
      if (!stage || !panel) throw new Error('no stage or panel');
      // On wide screens the panel lies over the left of the stage.
      const left = panel.y < stage.y + stage.height - 1 ? panel.x + panel.width : stage.x;
      for (const tag of await page.locator('.story-tag:visible').all())
        await expect(async () => {
          const box = await tag.boundingBox();
          if (!box) throw new Error('label not drawn');
          expect(box.x).toBeGreaterThanOrEqual(left);
          expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width);
          expect(box.y).toBeGreaterThanOrEqual(stage.y);
          expect(box.y + box.height).toBeLessThanOrEqual(stage.y + stage.height);
        }, scene).toPass({ timeout: 5_000 });
    }
  });
