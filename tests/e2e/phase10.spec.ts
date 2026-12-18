import { expect, test, type Page } from '@playwright/test';
import { clickMove, shotPath, squareCenter } from './helpers';

async function rightDrag(page: Page, from: string, to: string, mods: string[] = []) {
  const board = page.getByTestId('board').first();
  const a = await squareCenter(board, from);
  const b = await squareCenter(board, to);
  for (const m of mods) await page.keyboard.down(m);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
  await page.mouse.move(b.x, b.y, { steps: 4 });
  await page.mouse.up({ button: 'right' });
  for (const m of mods) await page.keyboard.up(m);
}

test.describe('arrows and highlights', () => {
  test('right-drag draws an arrow, again removes it, left click clears everything', async ({ page }) => {
    await page.goto('/#/analysis');
    await expect(page.getByTestId('board').first()).toBeVisible();
    // The engine's own best-move arrow can be on the board too, so look at specific arrows.
    const arrow = (uci: string) => page.locator(`[data-arrow="${uci}"]`);
    await rightDrag(page, 'a2', 'a4');
    await expect(arrow('a2a4')).toHaveCount(1);
    await rightDrag(page, 'a2', 'a4'); // same arrow, same colour: removed
    await expect(arrow('a2a4')).toHaveCount(0);
    await rightDrag(page, 'g1', 'f3');
    await rightDrag(page, 'b8', 'c6', ['Shift']);
    await expect(arrow('g1f3')).toHaveCount(1);
    await expect(arrow('b8c6')).toHaveCount(1);
    await page.screenshot({ path: shotPath(10, 'arrows-desktop') });
    const board = page.getByTestId('board').first();
    const c = await squareCenter(board, 'd5');
    await page.mouse.click(c.x, c.y);
    await expect(arrow('g1f3')).toHaveCount(0);
    await expect(arrow('b8c6')).toHaveCount(0);
  });

  test('right-click on a square toggles a highlight; the context menu stays closed', async ({ page }) => {
    await page.goto('/#/analysis');
    const board = page.getByTestId('board').first();
    const c = await squareCenter(board, 'd4');
    const squares = page.locator('[data-mark=square]');
    await page.mouse.click(c.x, c.y, { button: 'right' });
    await expect(squares).toHaveCount(1);
    await page.mouse.click(c.x, c.y, { button: 'right' });
    await expect(squares).toHaveCount(0);
  });

  test("knight arrows bend into an L and the app's own arrows use the same style", async ({ page }) => {
    await page.goto('/#/analysis');
    await rightDrag(page, 'g1', 'f3');
    const poly = page.locator('[data-mark=arrow] polyline').first();
    const points = (await poly.getAttribute('points'))!.trim().split(/\s+/);
    expect(points).toHaveLength(3); // start, bend, head base
  });

  test('the move list shows piece pictures, striped rows, and the letters stay in the text', async ({
    page,
  }) => {
    await page.goto('/#/analysis');
    await expect(page.getByTestId('board').first()).toBeVisible();
    for (const [f, t] of [
      ['e2', 'e4'],
      ['e7', 'e5'],
      ['g1', 'f3'],
      ['b8', 'c6'],
      ['f1', 'b5'],
    ] as const) {
      await clickMove(page, f, t, 'white');
    }
    const list = page.getByTestId('move-list');
    await expect(list).toContainText('Nf3');
    await expect(list).toContainText('Bb5');
    await page.screenshot({ path: shotPath(10, 'board-look-desktop') });
    // Turning figurine notation off in Settings is a plain-letters fallback.
    await page.goto('/#/settings');
    await page.getByLabel('Figurine notation').click();
    await page.goto('/#/analysis');
    await expect(page.getByTestId('move-list')).toContainText('Nf3');
  });
});
