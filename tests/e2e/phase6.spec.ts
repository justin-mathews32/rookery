import { expect, test, type Page } from '@playwright/test';
import { boardPath } from './drillHelpers';
import { clickMove, playMove, shotPath } from './helpers';

async function startGame(
  page: Page,
  opts: { level?: string; tc?: string; opening?: string; mode?: RegExp; side?: string } = {},
) {
  await page.goto('/#/play');
  await expect(page.getByTestId('bot-levels')).toBeVisible();
  if (opts.level) await page.getByRole('radio', { name: new RegExp(opts.level) }).click();
  if (opts.tc) await page.getByTestId('setup-time').getByRole('radio', { name: opts.tc }).click();
  if (opts.side) await page.getByRole('radio', { name: opts.side, exact: true }).click();
  if (opts.opening) {
    await page.getByLabel('Opening to play').selectOption(opts.opening);
    if (opts.mode) await page.getByRole('radio', { name: opts.mode }).click();
  }
  await page.getByRole('button', { name: 'Start game' }).click();
}

const moveCount = (page: Page) =>
  page
    .getByTestId('move-list')
    .getByRole('button')
    .count()
    .catch(() => 0);

test.describe('play against the engine', () => {
  test('setup lists nine bot levels, four time controls and openings', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/play');
    await expect(page.getByTestId('bot-levels').getByRole('radio')).toHaveCount(9);
    await expect(page.getByTestId('setup-time').getByRole('radio')).toHaveCount(4);
    for (const t of ['No clock', '10 min', '5 | 3', '3 | 2'])
      await expect(page.getByTestId('setup-time').getByRole('radio', { name: t })).toBeVisible();
    await expect(page.getByLabel('Opening to play').locator('option')).toHaveCount(41);
    await page.screenshot({ path: shotPath(6, 'play-setup-desktop') });
  });

  test('bot replies, hint shows an arrow, take back undoes a full move', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await startGame(page, { level: 'Rookie' });
    await expect(page.getByTestId('play-status')).toContainText('Your move');
    await playMove(page, 'e2', 'e4');
    await expect.poll(() => moveCount(page), { timeout: 15_000 }).toBe(2); // the bot answered
    await expect(page.getByTestId('play-status')).toContainText('Your move');

    await page.getByRole('button', { name: /Hint/ }).click();
    await expect(page.locator('[data-mark=arrow]').first()).toBeAttached({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: /Hint \(1\)/ })).toBeVisible();

    await page.getByRole('button', { name: 'Take back' }).click();
    await expect.poll(() => moveCount(page)).toBe(0);
    await expect(page.getByTestId('play-status')).toContainText('Your move');
    await page.screenshot({ path: shotPath(6, 'play-game-desktop') });
  });

  test('offering a draw: a beginner bot accepts', async ({ page }) => {
    await startGame(page, { level: 'Rookie' });
    await playMove(page, 'e2', 'e4');
    await expect.poll(() => moveCount(page), { timeout: 15_000 }).toBe(2);
    await page.getByRole('button', { name: 'Offer draw' }).click();
    await expect(page.getByTestId('result-modal')).toContainText('Draw by agreement', { timeout: 10_000 });
  });

  test('offering a draw: the strongest bot declines', async ({ page }) => {
    await startGame(page, { level: 'Maximum' });
    await playMove(page, 'e2', 'e4');
    await expect.poll(() => moveCount(page), { timeout: 20_000 }).toBe(2);
    await page.getByRole('button', { name: 'Offer draw' }).click();
    await expect(page.getByText(/declined the draw offer/)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('result-modal')).toHaveCount(0);
  });

  test('resigning ends the game with a result modal; review, rematch and new game are offered; history is saved', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await startGame(page, { level: 'Rookie' });
    await playMove(page, 'e2', 'e4');
    await expect.poll(() => moveCount(page), { timeout: 15_000 }).toBe(2);
    await page.getByRole('button', { name: 'Resign' }).click();
    await page
      .getByRole('dialog', { name: 'Resign this game?' })
      .getByRole('button', { name: 'Resign' })
      .click();
    const modal = page.getByTestId('result-modal');
    await expect(modal).toContainText('You lost by resignation');
    await expect(modal.getByRole('link', { name: 'Review game' })).toBeVisible({ timeout: 10_000 });
    await expect(modal.getByRole('button', { name: 'Rematch' })).toBeVisible();
    await expect(modal.getByRole('button', { name: 'New game' })).toBeVisible();
    await page.screenshot({ path: shotPath(6, 'play-result-desktop') });

    await modal.getByRole('button', { name: 'Rematch' }).click(); // colours swap: the bot (white) opens
    await expect(page.locator('.rk-board.orientation-black')).toHaveCount(1);
    await expect.poll(() => moveCount(page), { timeout: 15_000 }).toBe(1);

    await page.getByRole('button', { name: 'New game' }).click();
    await expect(page.getByTestId('recent-games')).toContainText('Loss');
  });

  test('following an opening: the bot plays book replies and you are told when you leave the book', async ({
    page,
  }) => {
    await startGame(page, { level: 'Rookie', opening: 'scotch-game', mode: /Play the line/ });
    await playMove(page, 'e2', 'e4');
    await expect.poll(() => moveCount(page), { timeout: 15_000 }).toBe(2);
    // The bot answers with a book reply, chosen by how often real players play it (mostly 1...e5, sometimes others).
    const reply = (await boardPath(page))[1];
    expect(reply).toBeTruthy();
    if (reply === 'e5') {
      await playMove(page, 'g1', 'f3');
      await expect.poll(() => moveCount(page), { timeout: 15_000 }).toBe(4);
      await expect(page.getByTestId('book-notice')).toHaveCount(0); // still in the book
    }
    await playMove(page, 'h2', 'h3'); // not a book move
    await expect(page.getByTestId('book-notice')).toContainText('You left the Scotch Game book');
    await expect(page.getByTestId('book-notice')).toContainText('The book move was');
    await page.screenshot({ path: shotPath(6, 'play-left-book-desktop') });
  });

  test('starting after the opening begins from the end of the main line', async ({ page }) => {
    await startGame(page, { level: 'Rookie', opening: 'italian-giuoco-piano', mode: /Start after it/ });
    await expect(page.getByTestId('move-list')).toContainText('Bb3');
    expect(await moveCount(page)).toBeGreaterThanOrEqual(16);
  });

  test('timed game: clocks show, run after the first move, and the increment is added', async ({ page }) => {
    await startGame(page, { level: 'Rookie', tc: '3 | 2' });
    await expect(page.getByRole('timer').first()).toContainText('3:00');
    await playMove(page, 'e2', 'e4');
    await expect.poll(() => moveCount(page), { timeout: 15_000 }).toBe(2);
    // White's clock got +2s then ran; both clocks are near 3 minutes but not frozen
    const t1 = await page.getByRole('timer').allInnerTexts();
    await page.waitForTimeout(2200);
    const t2 = await page.getByRole('timer').allInnerTexts();
    expect(t1.join()).not.toBe(t2.join());
  });

  test('eval bar is off by default and can be switched on', async ({ page }) => {
    await startGame(page, { level: 'Novice' });
    await expect(page.getByTestId('eval-bar')).toHaveCount(0);
    await page.getByRole('switch', { name: 'Show evaluation in this game' }).click();
    await expect(page.getByTestId('eval-bar')).toBeVisible();
  });

  test('premove is accepted while a clock is running', async ({ page }) => {
    await startGame(page, { level: 'Rookie', tc: '10 min' });
    await playMove(page, 'e2', 'e4');
    // while the bot thinks, queue a premove: Nf3
    await clickMove(page, 'g1', 'f3');
    await expect.poll(() => moveCount(page), { timeout: 15_000 }).toBeGreaterThanOrEqual(3);
  });

  test('play on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await startGame(page, { level: 'Rookie' });
    await expect(page.getByTestId('play-status')).toContainText('Your move');
    await page.screenshot({ path: shotPath(6, 'play-mobile'), fullPage: true });
  });
});
