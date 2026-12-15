import { expect, test } from '@playwright/test';
import { clickMove, dragMove, shotPath } from './helpers';

test.describe('board and shell', () => {
  test('click-to-move, drag, stepping, flip', async ({ page }) => {
    await page.goto('/#/analysis');
    await expect(page.getByTestId('board')).toBeVisible();

    await clickMove(page, 'e2', 'e4');
    await expect(page.getByTestId('move-list')).toContainText('e4');
    await dragMove(page, 'e7', 'e5');
    await expect(page.getByTestId('move-list')).toContainText('e5');
    await clickMove(page, 'g1', 'f3');
    await expect(page.getByTestId('move-list')).toContainText('Nf3');

    // illegal move is ignored
    await clickMove(page, 'a1', 'a5');
    await expect(page.getByTestId('move-list').getByRole('button')).toHaveCount(3);

    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('button', { name: 'e5' })).toHaveAttribute('aria-current', 'true');
    await page.keyboard.press('ArrowUp');
    await expect(page.getByRole('button', { name: 'Go to start' })).toBeDisabled();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('button', { name: 'Next move' })).toBeDisabled();

    await expect(page.locator('.rk-board.orientation-white')).toHaveCount(1);
    await page.keyboard.press('f');
    await expect(page.locator('.rk-board.orientation-black')).toHaveCount(1);
    await expect(page.getByTestId('player-top')).toContainText('White');
  });

  test('legal-move dots appear on selection', async ({ page }) => {
    await page.goto('/#/analysis');
    const board = page.getByTestId('board');
    const box = (await board.boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.5625, box.y + box.height * 0.8125); // e2
    await expect(page.locator('cg-board square.move-dest')).toHaveCount(2);
  });

  test('promotion picker', async ({ page }) => {
    await page.goto('/#/analysis');
    await page.getByRole('tab', { name: 'Position' }).click();
    // load a position via the store is not exposed; play a quick pawn race instead
    await page.getByRole('tab', { name: 'Moves' }).click();
    const seq: [string, string][] = [
      ['a2', 'a4'], ['b7', 'b5'], ['a4', 'b5'], ['a7', 'a6'], ['b5', 'a6'], ['c8', 'b7'], ['a6', 'b7'], ['d7', 'd6'],
    ];
    for (const [f, t] of seq) await clickMove(page, f, t);
    await clickMove(page, 'b7', 'a8');
    await expect(page.getByRole('dialog', { name: 'Choose promotion piece' })).toBeVisible();
    await page.screenshot({ path: shotPath(1, 'promotion-desktop') });
    await page.getByRole('button', { name: 'Promote to Knight' }).click();
    await expect(page.getByTestId('move-list')).toContainText('bxa8=N');
  });

  test('settings persist across reload', async ({ page }) => {
    await page.goto('/#/settings');
    await page.getByRole('radio', { name: 'Brown' }).click();
    await page.getByRole('radio', { name: 'Merida' }).click();
    await page.getByRole('switch', { name: 'Show evaluation bar' }).click();
    await page.reload();
    await expect(page.getByRole('radio', { name: 'Brown' })).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('radio', { name: 'Merida' })).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('switch', { name: 'Show evaluation bar' })).toHaveAttribute('aria-checked', 'false');
    await page.goto('/#/analysis');
    await expect(page.getByTestId('eval-bar')).toHaveCount(0);
  });

  test('sidebar navigates and collapses', async ({ page, viewport }) => {
    test.skip((viewport?.width ?? 0) < 900, 'desktop only');
    await page.goto('/#/analysis');
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Learn' }).click();
    await expect(page.getByRole('heading', { name: 'Learn' })).toBeVisible();
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  });
});

test.describe('screenshots', () => {
  test('desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/analysis');
    for (const [f, t] of [['e2', 'e4'], ['e7', 'e5'], ['g1', 'f3'], ['b8', 'c6'], ['f1', 'c4'], ['g8', 'f6']] as const) await clickMove(page, f, t);
    await page.waitForTimeout(400);
    await page.screenshot({ path: shotPath(1, 'analysis-desktop') });
    await page.goto('/#/settings');
    await page.waitForTimeout(200);
    await page.screenshot({ path: shotPath(1, 'settings-desktop') });
  });

  test('mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/analysis');
    for (const [f, t] of [['e2', 'e4'], ['e7', 'e5'], ['g1', 'f3']] as const) await clickMove(page, f, t);
    await page.waitForTimeout(400);
    await page.screenshot({ path: shotPath(1, 'analysis-mobile'), fullPage: true });
    await page.goto('/#/settings');
    await page.waitForTimeout(200);
    await page.screenshot({ path: shotPath(1, 'settings-mobile'), fullPage: true });
  });
});
