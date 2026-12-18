import { expect, test } from '@playwright/test';
import { getOpening, playLinePerfectly } from './drillHelpers';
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
});
