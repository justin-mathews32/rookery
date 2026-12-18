import { expect, test } from '@playwright/test';
import { getOpening, getTrap, learnMainLine, nodeAt, boardPath, playLinePerfectly, playSan } from './drillHelpers';
import { clickMove, shotPath } from './helpers';

test.describe('drill mode', () => {
  test('setup screen shows every drill type and an empty due queue for a new user', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/drill');
    await expect(page.getByTestId('card-due')).toBeVisible();
    await expect(page.getByTestId('card-opening')).toBeVisible();
    await expect(page.getByTestId('card-repertoire')).toBeVisible();
    await expect(page.getByTestId('card-positions')).toBeVisible();
    await expect(page.getByTestId('card-traps')).toBeVisible();
    await expect(page.getByTestId('due-count')).toHaveText('0');
    await expect(page.getByRole('button', { name: 'Start due drill' })).toBeDisabled();
    await page.screenshot({ path: shotPath(5, 'drill-setup-desktop') });
  });

  test('a wrong move is undone, marked with a red X, explained, and must be replayed', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/drill?opening=scotch-game');
    await expect(page.getByLabel('Opening to drill')).toHaveValue('scotch-game');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.getByTestId('drill-status')).toContainText('Your move');

    await clickMove(page, 'd2', 'd4'); // not the book move
    await expect(page.locator('cg-board square.wrong')).toHaveCount(1);
    await expect(page.getByTestId('drill-status')).toContainText('d4 is not the book move');
    await expect(page.getByTestId('drill-status')).toContainText('e4 is the book move');
    await expect(page.locator('[data-mark=arrow]').first()).toBeAttached(); // arrow for the right move
    expect(await boardPath(page)).toEqual([]); // the wrong move was undone
    await page.screenshot({ path: shotPath(5, 'drill-wrong-move-desktop') });

    await clickMove(page, 'e2', 'e4'); // now play the book move
    await expect(page.locator('cg-board square.wrong')).toHaveCount(0);
    await expect.poll(() => boardPath(page).then((p) => p[0])).toBe('e4');
    // finish the line, then check it recorded exactly one mistake
    await playLinePerfectly(page, getOpening('scotch-game'));
    await expect(page.getByTestId('item-result')).toContainText('1 mistake');
  });

  test('a full session as White: perfect lines, summary, and stored progress', async ({ page }) => {
    test.slow(); // plays whole lines with real opponent pauses
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/drill?opening=scotch-game');
    await page.getByRole('radio', { name: '3', exact: true }).click();
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    for (let i = 0; i < 3; i++) {
      await expect(page.getByTestId('drill-progress')).toContainText(`Line ${i + 1} of 3`);
      await playLinePerfectly(page, getOpening('scotch-game'));
      await expect(page.getByTestId('item-result')).toContainText('Perfect');
      if (i === 0) await page.screenshot({ path: shotPath(5, 'drill-line-complete-desktop') });
      await page.getByRole('button', { name: i === 2 ? 'Finish session' : 'Next' }).click();
    }
    await expect(page.getByTestId('drill-summary')).toBeVisible();
    await expect(page.getByTestId('stat-accuracy')).toContainText('100%');
    await expect(page.getByTestId('stat-review')).toContainText('0');
    await page.screenshot({ path: shotPath(5, 'drill-summary-desktop') });
    await page.getByRole('button', { name: 'Back to drills' }).click();
    await expect(page.getByTestId('card-due')).toBeVisible();
  });

  test('playing Black: the opponent moves first and the board is flipped', async ({ page }) => {
    test.slow(); // plays whole lines with real opponent pauses
    await page.goto('/#/drill?opening=caro-kann');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.locator('.rk-board.orientation-black')).toHaveCount(1);
    // The opponent opens first, with a reply weighted by what real players choose (mostly e4, sometimes d4 or others).
    await expect.poll(() => boardPath(page).then((p) => p.length)).toBeGreaterThanOrEqual(1);
    await expect(page.getByTestId('drill-status')).toContainText('Your move');
    await playLinePerfectly(page, getOpening('caro-kann'));
    await expect(page.getByTestId('item-result')).toContainText('Perfect');
  });

  test('learned lines appear in the due queue and can be drilled', async ({ page }) => {
    test.slow(); // plays whole lines with real opponent pauses
    await learnMainLine(page, 'london-system');
    await page.goto('/#/drill');
    await expect(page.getByTestId('due-count')).toHaveText('1');
    await expect(page.getByTestId('card-due')).toContainText('1 new from Learn');
    await page.getByRole('button', { name: 'Start due drill' }).click();
    // a due drill follows the learned line exactly
    const o = getOpening('london-system');
    await playLinePerfectly(page, o);
    await expect(page.getByTestId('item-result')).toContainText('Perfect');
    await expect(page.getByTestId('item-result')).toContainText('see it again in 1 day');
    await page.getByRole('button', { name: 'Finish session' }).click();
    await page.getByRole('button', { name: 'Back to drills' }).click();
    await expect(page.getByTestId('due-count')).toHaveText('0'); // graded, due tomorrow
  });

  test('hint shows the book move and lowers the grade; giving up ends the line', async ({ page }) => {
    await page.goto('/#/drill?opening=italian-giuoco-piano');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.getByTestId('drill-status')).toContainText('Your move');
    for (let i = 0; i < 3; i++) await page.getByRole('button', { name: /^Hint/ }).click(); // piece, square, then the move
    await expect(page.getByTestId('drill-status')).toContainText('Hint: play e4');
    await clickMove(page, 'e2', 'e4');
    await expect.poll(() => boardPath(page).then((p) => p[0])).toBe('e4');
    await page.getByRole('button', { name: 'Give up' }).click();
    await expect(page.getByTestId('item-result')).toContainText('Needs more practice');
  });

  test('random position drill asks for the book move', async ({ page }) => {
    await page.goto('/#/drill');
    await page.getByTestId('card-positions').getByRole('button', { name: 'Start 10 positions' }).click();
    await expect(page.getByTestId('drill-progress')).toContainText('Position 1 of 10');
    await expect(page.getByTestId('drill-status')).toContainText('book move');
    const path = await boardPath(page);
    expect(path.length).toBeGreaterThanOrEqual(3);
    // the panel names the opening this position comes from
    const name = (await page.getByTestId('item-label').innerText()).trim();
    const { openings } = JSON.parse((await import('node:fs')).readFileSync('src/data/repertoire.json', 'utf8')) as { openings: ReturnType<typeof getOpening>[] };
    const o = openings.find((x) => x.name === name)!;
    const next = nodeAt(o, path)!.children.find((c) => !c.avoid)!;
    const dir = (o.side) as 'white' | 'black';
    await playSan(page, path, next.san, dir);
    await expect(page.getByTestId('item-result')).toContainText('Position');
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByTestId('drill-progress')).toContainText('Position 2 of 10');
  });

  test('trap drill: the springer plays the trap from memory', async ({ page }) => {
    await page.goto('/#/drill');
    await page.getByLabel('Trap to drill').selectOption('legal-mate');
    await page.getByRole('button', { name: 'Start trap drill' }).click();
    await expect(page.getByTestId('drill-progress')).toContainText('Trap 1 of 1');
    const sans = getTrap('legal-mate').moves.split(' ');
    for (let ply = 0; ply < sans.length; ply++) {
      if (ply % 2 === 0) {
        await expect(page.getByTestId('drill-status')).toContainText('Your move', { timeout: 6000 });
        const path = await boardPath(page);
        expect(path).toEqual(sans.slice(0, ply));
        await playSan(page, path, sans[ply]!, 'white');
        await expect.poll(async () => (await boardPath(page)).length, { timeout: 4000 }).toBeGreaterThan(ply);
      }
    }
    await expect(page.getByTestId('item-result')).toContainText('Perfect', { timeout: 8000 });
  });

  test('drill on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/drill?opening=scotch-game');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.getByTestId('drill-status')).toContainText('Your move');
    await page.screenshot({ path: shotPath(5, 'drill-mobile'), fullPage: true });
  });
});
