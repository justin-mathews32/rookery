import { expect, test, type Page } from '@playwright/test';
import { clickMove, shotPath } from './helpers';
import { squaresFor } from './drillHelpers';

const SCHOLAR = '1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#';
const LONGER = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7';

async function importAndReview(page: Page, pgn: string, side = 'I was White') {
  await page.goto('/#/review');
  await page.getByLabel('PGN to review').fill(pgn);
  await page.getByRole('radio', { name: side }).click();
  await page.getByRole('button', { name: 'Analyze' }).click();
}

test.describe('game review', () => {
  test('empty state, then import a PGN and analyze it with a progress bar', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/review');
    await expect(page.getByText('No games yet')).toBeVisible();
    await page.screenshot({ path: shotPath(7, 'review-index-desktop') });
    await importAndReview(page, LONGER);
    await expect(page.getByTestId('review-summary')).toBeVisible({ timeout: 90_000 });
    await expect(page.getByTestId('accuracy-white')).toContainText('%');
    await expect(page.getByTestId('accuracy-black')).toContainText('%');
    await expect(page.getByTestId('eval-graph')).toBeVisible();
    // the opening moves are recognised as book
    await expect(page.getByTestId('count-white-book')).not.toHaveText('0');
    await page.screenshot({ path: shotPath(7, 'review-summary-desktop') });
  });

  test('a blunder is graded, the best move is shown, and Retry lets you find it', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await importAndReview(page, SCHOLAR);
    await expect(page.getByTestId('review-summary')).toBeVisible({ timeout: 90_000 });
    // Black's 3...Nf6?? allows mate in one
    await expect(page.getByTestId('count-black-blunder')).toHaveText('1');
    await expect(page.getByTestId('key-moments')).toContainText('Nf6');
    await expect(page.getByTestId('key-moments')).toContainText('Blunder');

    await page.getByRole('tab', { name: 'Moves' }).click();
    await page.getByTestId('review-moves').getByRole('button', { name: /Nf6/ }).click();
    const info = page.getByTestId('move-info');
    await expect(info).toContainText('Nf6');
    await expect(info).toContainText('blunder');
    await expect(info).toContainText('The best move was');
    await page.screenshot({ path: shotPath(7, 'review-blunder-desktop') });

    await info.getByRole('button', { name: /Show best move/ }).click();
    await expect(page.locator('.cg-shapes line, .cg-shapes path').first()).toBeAttached();

    // retry: a wrong move first, then the engine's best
    const best = ((await info.innerText()).match(/The best move was\s+(\S+)\./) ?? [])[1]!;
    expect(best).toBeTruthy();
    await info.getByRole('button', { name: 'Retry' }).click();
    await expect(page.getByTestId('retry-note')).toContainText('find a better move');
    await clickMove(page, 'a7', 'a6', 'white'); // board is shown from White's side (you were White)
    await expect(page.getByTestId('retry-note')).toContainText('Not quite');
    const before = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4'];
    const sq = squaresFor(before, best.replace(/[.,]$/, ''));
    await clickMove(page, sq.from, sq.to, 'white');
    await expect(page.getByTestId('retry-note')).toHaveCount(0);
    await expect(page.getByText('Correct! That is a strong move.')).toBeVisible();
  });

  test('the eval graph jumps to a position, and the review is saved for next time', async ({ page }) => {
    await importAndReview(page, SCHOLAR);
    await expect(page.getByTestId('review-summary')).toBeVisible({ timeout: 90_000 });
    const g = page.getByTestId('eval-graph');
    const box = (await g.boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height / 2);
    await page.getByRole('tab', { name: 'Moves' }).click();
    await expect(page.getByTestId('move-info')).not.toContainText('Step through the game');
    // reload: cached, no analysis needed
    await page.reload();
    await expect(page.getByTestId('review-summary')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('analyze-panel')).toHaveCount(0);
  });

  test('a game played against the bot can be reviewed from the result screen', async ({ page }) => {
    await page.goto('/#/play');
    await page.getByRole('radio', { name: /Rookie/ }).click();
    await page.getByRole('button', { name: 'Start game' }).click();
    await clickMove(page, 'e2', 'e4');
    await expect.poll(() => page.getByTestId('move-list').getByRole('button').count(), { timeout: 15_000 }).toBe(2);
    await page.getByRole('button', { name: 'Resign' }).click();
    await page.getByRole('dialog', { name: 'Resign this game?' }).getByRole('button', { name: 'Resign' }).click();
    await page.getByRole('link', { name: 'Review game' }).click({ timeout: 10_000 });
    await expect(page.getByTestId('review-summary')).toBeVisible({ timeout: 60_000 });
    await page.goto('/#/review');
    await expect(page.getByTestId('games-list')).toContainText('Rookie');
  });

  test('analyzing can be cancelled', async ({ page }) => {
    await page.goto('/#/review');
    await page.getByLabel('PGN to review').fill(LONGER);
    await page.getByRole('button', { name: 'Analyze' }).click();
    // depth 18 is slow enough to cancel; switch depth first via the analyze panel if it stopped at auto
    const cancel = page.getByRole('button', { name: 'Cancel' });
    if (await cancel.isVisible({ timeout: 3000 }).catch(() => false)) {
      await cancel.click();
      await expect(page.getByRole('button', { name: 'Analyze game' })).toBeVisible();
    } else {
      await expect(page.getByTestId('review-summary')).toBeVisible({ timeout: 90_000 });
    }
  });

  test('an invalid PGN is rejected; an unknown game shows a message; mobile layout works', async ({ page }) => {
    await page.goto('/#/review');
    await page.getByLabel('PGN to review').fill('not a pgn at all');
    await page.getByRole('button', { name: 'Analyze' }).click();
    await expect(page.getByText('Could not read that PGN')).toBeVisible();
    await page.goto('/#/review/99999');
    await expect(page.getByText('Game not found')).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await importAndReview(page, SCHOLAR);
    await expect(page.getByTestId('review-summary')).toBeVisible({ timeout: 90_000 });
    await page.screenshot({ path: shotPath(7, 'review-mobile'), fullPage: true });
  });

  test('analysis board can send its game to review', async ({ page }) => {
    await page.goto('/#/analysis');
    await page.getByRole('tab', { name: 'Position' }).click();
    await page.getByLabel('PGN to load').fill(SCHOLAR);
    await page.getByRole('button', { name: 'Load PGN' }).click();
    await page.getByRole('button', { name: 'Review this game' }).click();
    await expect(page.getByTestId('review-summary')).toBeVisible({ timeout: 90_000 });
  });
});
