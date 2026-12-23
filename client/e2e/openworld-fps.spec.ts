import { expect, test } from '@playwright/test';

// docs/specs/openworld-fps.md: ?view=fps draws the Open world from the hero's eye, within the frame's triangle budget.
type Hooks = { __openworldCamera: () => { eye: [number, number, number] }; __renderCost: { triangles: number } };

test('?view=fps puts the eye low, up walks forward and the frame stays under 750 000 triangles', async ({ page }) => {
  await page.goto('./?bot=off&openworld=3&quality=high&view=fps');
  await expect.poll(() => page.evaluate(() => document.body.dataset.openworldAt)).toBe('0,0');
  await expect.poll(() => page.evaluate(() => document.body.dataset.veil)).toBeUndefined(); // the first world frame is shown
  const triangles = () => page.evaluate(() => (window as unknown as Hooks).__renderCost.triangles);
  await expect.poll(triangles).toBeGreaterThan(100_000);
  expect(await triangles()).toBeLessThan(750_000);
  const eye = () => page.evaluate(() => (window as unknown as Hooks).__openworldCamera().eye);
  const start = await eye();
  expect(start[1]).toBeLessThan(5);
  await page.keyboard.down('ArrowUp');
  await expect.poll(async () => (await eye())[2]).toBeLessThan(start[2] - 1); // forward is -z at the first yaw
  await page.keyboard.up('ArrowUp');
});
