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
});
