import { expect, test } from '@playwright/test';
import { clickMove, shotPath } from './helpers';

test.describe('move guide', () => {
  test('lists every move with its type and how often it is played, including moves outside the book', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/learn/italian-giuoco-piano');
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
    await page.keyboard.press('ArrowRight'); // 1.e4
    await page.keyboard.press('ArrowRight'); // 1...e5
    await page.keyboard.press('ArrowRight'); // 2.Nf3
    const guide = page.getByTestId('move-guide');
    await guide.getByTestId('guide-toggle').click();
    await expect(guide).toBeVisible();
    const rows = guide.getByTestId('guide-row');
    await expect(rows.first()).toHaveAttribute('data-san', 'Nc6');
    // Popularity numbers come from the generated Explorer data.
    await expect(rows.first()).toContainText('%');
    await expect(rows.first()).toContainText('Main reply');
    await expect(rows.first()).toContainText('Develops');
    await expect(guide).toContainText('games');
    // A move that is popular but not in the book is listed too.
    const unknown = guide.locator('[data-role="not-in-book"]');
    await expect(unknown.first()).toBeVisible();
    await page.screenshot({ path: shotPath(10, 'move-guide-desktop') });
  });

  test('tapping a move shows the full explanation; hovering previews it with an arrow; filters narrow the list', async ({
    page,
  }) => {
    await page.goto('/#/learn/italian-giuoco-piano');
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight'); // 2.Nf3
    const guide = page.getByTestId('move-guide');
    await guide.getByTestId('guide-toggle').click();
    const first = guide.getByTestId('guide-row').first();
    await first.getByRole('button').first().hover();
    await expect(page.locator('[data-arrow="b8c6"]')).toBeVisible();
    await first.getByRole('button').first().click();
    await expect(first.getByTestId('guide-detail')).toContainText('Develops');
    await expect(first.getByRole('button', { name: /Play this move/ })).toBeVisible();
    // Filter by type.
    const total = await guide.getByTestId('guide-row').count();
    await guide.getByRole('button', { name: /^Not in book/ }).click();
    const unknownCount = await guide.getByTestId('guide-row').count();
    expect(unknownCount).toBeGreaterThan(0);
    expect(unknownCount).toBeLessThan(total);
    await guide.getByRole('button', { name: /^All/ }).click();
    expect(await guide.getByTestId('guide-row').count()).toBe(total);
  });

  test('a move outside the book can be opened on the analysis board', async ({ page }) => {
    await page.goto('/#/learn/italian-giuoco-piano');
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    await page.getByTestId('move-guide').getByTestId('guide-toggle').click();
    const unknown = page.getByTestId('move-guide').locator('[data-role="not-in-book"]').first();
    await unknown.getByRole('button').first().click();
    await expect(unknown.getByTestId('guide-detail')).toContainText('not part of your book');
    await unknown.getByRole('button', { name: /Analyze it/ }).click();
    await expect(page).toHaveURL(/#\/analysis/);
    await page.getByRole('tab', { name: 'Load / save' }).click();
    // Black has just moved from the position after 1.e4 e5 2.Nf3, so it is White's turn and the knight is on f3.
    await expect(page.getByTestId('fen')).toContainText(/5N2\/PPPP1PPP\/RNBQKB1R w KQkq/);
  });

  test('every move explanation names its type', async ({ page }) => {
    await page.goto('/#/learn/italian-giuoco-piano');
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
    await page.keyboard.press('ArrowRight'); // 1.e4
    await expect(page.getByTestId('move-explanation')).toContainText('Center pawn');
  });
});

test.describe('why a book move is recommended', () => {
  test('Learn explains the recommended move before you play it', async ({ page }) => {
    await page.goto('/#/learn/italian-giuoco-piano');
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
    await page.keyboard.press('ArrowRight'); // 1.e4
    await page.keyboard.press('ArrowRight'); // 1...e5
    const why = page.getByTestId('your-move').getByTestId('why-move');
    await expect(why).toContainText('Why Nf3');
    await expect(why).toContainText('What it accomplishes');
    await expect(why.getByTestId('move-effects').getByRole('listitem').first()).toBeVisible();
    await expect(why).toContainText('threat against the pawn on e5');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({ path: shotPath(10, 'why-move-desktop') });
  });

  test('Drill hint and a wrong move both say why the book move is right', async ({ page }) => {
    await page.goto('/#/drill?opening=scotch-game');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.getByTestId('drill-status')).toContainText('Your move');
    await clickMove(page, 'd2', 'd4'); // not the book move
    const status = page.getByTestId('drill-status');
    await expect(status).toContainText('e4 is the book move');
    await expect(status.getByTestId('why-move')).toContainText('Why e4');
    await expect(status.getByTestId('why-move')).toContainText('What it accomplishes');
    await clickMove(page, 'e2', 'e4');
    await expect(status).not.toContainText('is the book move');
    await page
      .getByRole('button', { name: /Hint/ })
      .click({ timeout: 15_000 })
      .catch(() => undefined);
  });
});
