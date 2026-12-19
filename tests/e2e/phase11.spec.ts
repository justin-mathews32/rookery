import { expect, test } from '@playwright/test';
import { boardPath, getOpening, playLinePerfectly } from './drillHelpers';
import { clickMove, shotPath } from './helpers';

test.describe('active practice in Learn', () => {
  test('Practice turns a lesson into a quiz: a wrong move is explained, then the line is played from memory', async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/learn/scotch-game');
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
    await page.getByTestId('practice-line').click();
    await expect(page.getByTestId('drill-status')).toContainText('Your move');
    await page.screenshot({ path: shotPath(11, 'practice-start-desktop') });

    await clickMove(page, 'd2', 'd4'); // not the book move
    await expect(page.getByTestId('drill-status')).toContainText('is the book move');
    await expect(page.getByTestId('drill-status').getByTestId('why-move')).toBeVisible();
    await clickMove(page, 'e2', 'e4'); // try again with the right one
    await playLinePerfectly(page, getOpening('scotch-game'));
    await expect(page.getByTestId('item-result')).toBeVisible();
    await page.getByRole('button', { name: 'Finish session' }).click();

    // Back in the lesson, at the end of the line, with the result.
    await expect(page.getByTestId('practice-result')).toContainText(/mistake/);
    await expect(page.getByTestId('summary-card')).toBeVisible();
    await page.screenshot({ path: shotPath(11, 'practice-result-desktop') });
  });

  test('the end-of-line card offers Practice this line', async ({ page }) => {
    await page.goto('/#/learn/scotch-game');
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await expect(
      page.getByTestId('summary-card').getByRole('button', { name: /Practice this line/ }),
    ).toBeVisible();
  });

  test('the hint gives more help each time you press it: the piece, then the square, then the move', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/drill?opening=scotch-game');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.getByTestId('drill-status')).toContainText('Your move');
    const status = page.getByTestId('drill-status');
    const hintBtn = page.getByRole('button', { name: /^Hint/ });

    await hintBtn.click();
    await expect(page.getByTestId('hint-text')).toContainText('Hint 1 of 3: move your pawn');
    await expect(page.locator('cg-board square.hint-from')).toHaveCount(1);
    await expect(page.locator('cg-board square.hint-to')).toHaveCount(0);
    await expect(status).not.toContainText('e4');

    await hintBtn.click();
    await expect(page.getByTestId('hint-text')).toContainText('Hint 2 of 3');
    await expect(page.locator('cg-board square.hint-to')).toHaveCount(1);
    await page.screenshot({ path: shotPath(11, 'hint-level-2-desktop') });

    await hintBtn.click();
    await expect(status).toContainText('Hint: play e4');
    await expect(status.getByTestId('why-move')).toBeVisible();
    await expect(hintBtn).toBeDisabled();

    // The next position starts without help again.
    await clickMove(page, 'e2', 'e4');
    await expect(page.locator('cg-board square.hint-from')).toHaveCount(0);
  });

  test('Weak spots brings back the lines you got wrong', async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/drill');
    await expect(page.getByTestId('weak-count')).toHaveText('0');
    await expect(page.getByRole('button', { name: 'Practice weak spots' })).toBeDisabled();

    // Practice one line from Learn and get a move wrong on the way.
    await page.goto('/#/learn/scotch-game');
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
    await page.getByTestId('practice-line').click();
    await expect(page.getByTestId('drill-status')).toContainText('Your move');
    await clickMove(page, 'd2', 'd4'); // wrong
    await expect(page.getByTestId('drill-status')).toContainText('is the book move');
    await clickMove(page, 'e2', 'e4');
    await playLinePerfectly(page, getOpening('scotch-game'));
    await page.getByRole('button', { name: 'Finish session' }).click();
    await expect(page.getByTestId('practice-result')).toBeVisible();

    await page.goto('/#/drill');
    await expect(page.getByTestId('weak-count')).toHaveText('1');
    await expect(page.getByTestId('weak-list')).toContainText('Scotch Game');
    await expect(page.getByTestId('weak-list')).toContainText('wrong in 1 of 1 run');
    await page.screenshot({ path: shotPath(11, 'weak-spots-desktop') });
    await page.getByRole('button', { name: 'Practice weak spots' }).click();
    await expect(page.getByTestId('drill-progress')).toContainText('Line 1 of 1');

    // The same practice shows up on the Progress page, line by line, and survives a reload.
    await page.goto('/#/progress');
    const lines = page.getByTestId('lines-scotch-game');
    await expect(lines).toBeVisible();
    await expect(lines).toContainText('1 of');
    await lines.locator('summary').click();
    await expect(lines.locator('[data-status="learning"]')).toHaveCount(1);
    await expect(lines.locator('[data-status="learning"]')).toContainText('weak');
    await expect(lines.locator('[data-status="learning"]')).toContainText('1 run');
    await page.screenshot({ path: shotPath(11, 'progress-lines-desktop') });
    await page.reload();
    await expect(page.getByTestId('lines-scotch-game')).toBeVisible();
  });

  test('drill controls: flip the board, take a move back, restart the line', async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/drill?opening=scotch-game');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.getByTestId('drill-status')).toContainText('Your move');
    const controls = page.getByRole('group', { name: 'Board controls' });

    await expect(page.locator('.rk-board.orientation-white')).toHaveCount(1);
    await controls.getByRole('button', { name: /Flip/ }).click();
    await expect(page.locator('.rk-board.orientation-black')).toHaveCount(1);
    await controls.getByRole('button', { name: /Flip/ }).click();

    await expect(controls.getByRole('button', { name: /Take back/ })).toBeDisabled();
    await clickMove(page, 'e2', 'e4');
    await expect.poll(() => boardPath(page).then((p) => p.length)).toBeGreaterThanOrEqual(2); // e4 and the reply
    await expect(page.getByTestId('drill-status')).toContainText('Your move');
    await controls.getByRole('button', { name: /Take back/ }).click();
    await expect.poll(() => boardPath(page).then((p) => p.length)).toBe(0);
    await expect(controls.getByRole('button', { name: /Take back/ })).toBeDisabled();
    await clickMove(page, 'e2', 'e4'); // and play it again
    await expect.poll(() => boardPath(page).then((p) => p.length)).toBeGreaterThanOrEqual(2);

    await controls.getByRole('button', { name: /Restart/ }).click();
    await expect.poll(() => boardPath(page).then((p) => p.length)).toBe(0);
    await expect(page.getByTestId('drill-progress')).toContainText('Line 1 of');
    await page.screenshot({ path: shotPath(11, 'drill-controls-desktop') });
  });
});

test.describe('home screen', () => {
  test('a first-time visitor is told where to start, and the button opens the first lesson', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('start-here')).toBeVisible();
    await expect(page.getByTestId('start-here')).toContainText('Learn');
    await expect(page.getByTestId('start-here')).toContainText('Practice');
    await expect(page.getByTestId('start-here')).toContainText('Review');
    await page.screenshot({ path: shotPath(11, 'home-first-visit-desktop') });
    await page.getByTestId('start-first-lesson').click();
    await expect(page).toHaveURL(/#\/learn\/[a-z0-9-]+/);
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
  });

  test('works on a phone without sideways scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByTestId('start-here')).toBeVisible();
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(over).toBeLessThanOrEqual(1);
    await page.screenshot({ path: shotPath(11, 'home-first-visit-mobile') });
  });

  test("after some practice it shows today's work: continue, review and the streak", async ({ page }) => {
    test.slow();
    await page.goto('/#/learn/scotch-game');
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown'); // end of the first line: marks it as seen
    await expect(page.getByTestId('summary-card')).toBeVisible();
    await page.goto('/');
    await expect(page.getByText('Welcome back')).toBeVisible();
    await expect(page.getByTestId('continue-lesson')).toContainText('Scotch Game');
    await expect(page.getByTestId('home-streak')).toContainText('day streak');
    await page.screenshot({ path: shotPath(11, 'home-returning-desktop') });
    // what is due today is at the top of Drill
    await page.getByRole('navigation', { name: 'Main' }).first().getByRole('link', { name: /Drill/ }).click();
    await expect(page.getByTestId('card-due')).toBeVisible();
    await page.getByRole('button', { name: 'Start due drill' }).click();
    await expect(page.getByTestId('drill-progress')).toContainText('Line 1 of');
  });
});
