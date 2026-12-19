import { expect, test, type Page } from '@playwright/test';
import { clickMove, openSettingsMenu, shotPath, squareCenter } from './helpers';

const SCHOLAR = '1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#';
const html = (page: Page, attr: string) => page.evaluate((a) => document.documentElement.dataset[a], attr);

async function openAnalysisTab(page: Page) {
  await page.getByRole('tab', { name: 'Analysis', exact: true }).click();
  await expect(page.getByTestId('analysis-panel')).toBeVisible();
}

test.describe('three sections', () => {
  test('the sidebar has Learn, Drill and Analyze only, with a clear active state', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/learn');
    const nav = page.getByRole('navigation', { name: 'Main' }).first();
    await expect(nav.getByRole('link')).toHaveCount(4); // the logo and the three sections
    for (const name of ['Learn', 'Drill', 'Analyze'])
      await expect(nav.getByRole('link', { name })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Learn' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByRole('link', { name: 'Drill' })).not.toHaveAttribute('aria-current', 'page');
    await page.screenshot({ path: shotPath(14, 'learn-desktop') });
  });

  test('every older screen is a tab inside its section, at its old address', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const where: [string, string, string][] = [
      ['/#/learn', 'Learn', 'Browse all'],
      ['/#/openings', 'Learn', 'Browse all'],
      ['/#/drill', 'Drill', 'Play it out'],
      ['/#/play', 'Drill', 'Play it out'],
      ['/#/progress', 'Drill', 'Progress'],
      ['/#/review', 'Analyze', 'Games'],
      ['/#/analysis', 'Analyze', 'Board'],
      ['/#/explore', 'Analyze', 'Position'],
    ];
    for (const [url, section, tab] of where) {
      await page.goto(url);
      const nav = page.getByRole('navigation', { name: 'Main' }).first();
      await expect(nav.getByRole('link', { name: section }), url).toHaveAttribute('aria-current', 'page');
      await expect(page.getByTestId('section-tabs').getByRole('link', { name: tab }), url).toBeVisible();
    }
    // the tab strip moves between screens of one section
    await page.goto('/#/drill');
    await page.getByTestId('section-tabs').getByRole('link', { name: 'Progress' }).click();
    await expect(page).toHaveURL(/#\/progress/);
    await expect(page.getByTestId('section-tabs').getByRole('link', { name: 'Progress' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('the home address opens Learn, and the start-here help is at the top of it', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/#\/learn/);
    await expect(page.getByTestId('start-here')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Learn', exact: true })).toBeVisible();
  });

  test('on a tablet the sidebar is always the icon rail; on a phone it is a bottom tab bar', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.goto('/#/learn');
    const nav = page.getByRole('navigation', { name: 'Main' }).first();
    await expect(nav).toHaveCSS('width', '72px');
    await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toHaveCount(0);
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(nav).toHaveCSS('width', '232px');
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('navigation', { name: 'Main' }).last()).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(1); // the sidebar is gone
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(over).toBeLessThanOrEqual(1);
    await page.screenshot({ path: shotPath(14, 'learn-mobile') });
  });
});

test.describe('settings menu', () => {
  test('look, mode, board colors, pieces and the rating range are in one menu', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/learn');
    const menu = await openSettingsMenu(page);
    await page.screenshot({ path: shotPath(14, 'settings-menu-desktop') });
    await menu.getByRole('radio', { name: 'Clean Minimal' }).click();
    await expect.poll(() => html(page, 'look')).toBe('minimal');
    await menu.getByRole('radio', { name: 'Light' }).click();
    await expect.poll(() => html(page, 'mode')).toBe('light');
    await menu.getByRole('radio', { name: 'Gray' }).click();
    await menu.getByRole('radio', { name: 'Pixel' }).click();
    await menu.getByLabel('Rating range').selectOption('expert');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('settings-menu')).toHaveCount(0);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('rookery.settings.v1') ?? '{}'));
    expect(saved).toMatchObject({
      look: 'minimal',
      mode: 'light',
      boardTheme: 'gray',
      pieceSet: 'pixel',
      explorerBand: 'expert',
    });
  });

  test('the full Settings page is one link away', async ({ page }) => {
    await page.goto('/#/learn');
    const menu = await openSettingsMenu(page);
    await menu.getByRole('link', { name: 'All settings' }).click();
    await expect(page).toHaveURL(/#\/settings/);
    await expect(page.getByTestId('preview')).toBeVisible();
  });
});

test.describe('the shared analysis panel', () => {
  test('Learn: the Analysis tab shows the evaluation, move quality, percentages and a recommendation', async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/learn/scotch-game');
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
    await page.keyboard.press('ArrowRight'); // 1.e4
    await openAnalysisTab(page);
    await expect(page.getByTestId('analysis-eval')).toBeVisible();
    await expect(page.getByTestId('panel-eval-bar')).toBeVisible();
    await expect(page.getByTestId('analysis-eval-text')).toContainText('depth', { timeout: 30_000 });
    await expect(page.getByTestId('move-check')).toBeVisible();
    await expect(page.getByTestId('replies')).toBeVisible();
    await expect(page.getByTestId('recommend')).toBeVisible();
    // Nothing can be played from the panel here: the lesson controls the board.
    await expect(page.getByRole('button', { name: /^Play it/ })).toHaveCount(0);
    await page.screenshot({ path: shotPath(14, 'learn-analysis-desktop') });
    // Back to the lesson, where it was.
    await page.getByRole('tab', { name: 'Lesson' }).click();
    await expect(page.getByTestId('move-explanation')).toBeVisible();
  });

  test('Drill: the recommendation is hidden while it is your move, the rest is there', async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/drill?opening=scotch-game');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.getByTestId('drill-status')).toContainText('Your move');
    await openAnalysisTab(page);
    await expect(page.getByTestId('analysis-eval')).toBeVisible();
    await expect(page.getByTestId('replies')).toBeVisible();
    await expect(page.getByTestId('recommend-hidden')).toBeVisible();
    await expect(page.getByTestId('recommend')).toHaveCount(0);
    await page.screenshot({ path: shotPath(14, 'drill-analysis-desktop') });
    // Back in the drill, a right move still works.
    await page.getByRole('tab', { name: 'Drill', exact: true }).click();
    await clickMove(page, 'e2', 'e4');
    await expect(page.getByTestId('drill-status')).not.toContainText('Not the book move');
  });

  test('Analyze > Position: the panel is the main content and plays moves', async ({ page }) => {
    test.slow();
    await page.goto('/#/explore');
    await expect(page.getByTestId('analysis-panel')).toBeVisible();
    await expect(page.getByTestId('analysis-eval')).toBeVisible();
    await expect(page.getByTestId('replies')).toBeVisible();
    await expect(page.getByTestId('recommend')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: /^Play it/ }).first()).toBeVisible();
  });

  test('Analyze > Board has the same panel', async ({ page }) => {
    test.slow();
    await page.goto('/#/analysis');
    await clickMove(page, 'e2', 'e4');
    await openAnalysisTab(page);
    await expect(page.getByTestId('move-check')).toBeVisible();
    await expect(page.getByTestId('replies')).toBeVisible();
    await expect(page.getByTestId('recommend')).toBeVisible({ timeout: 30_000 });
  });

  test('Analyze > Games: a reviewed game has the same panel', async ({ page }) => {
    test.slow();
    await page.goto('/#/review');
    await page.getByLabel('PGN to review').fill(SCHOLAR);
    await page.getByRole('radio', { name: 'I was White' }).click();
    await page.getByRole('button', { name: 'Analyze' }).click();
    await expect(page.getByTestId('review-summary')).toBeVisible({ timeout: 90_000 });
    await page.keyboard.press('ArrowRight');
    await openAnalysisTab(page);
    await expect(page.getByTestId('analysis-eval')).toBeVisible();
    await expect(page.getByTestId('replies')).toBeVisible();
  });
});

test.describe('arrows in Analyze', () => {
  test('engine and hint arrows start off, a switch turns them on, and your own arrows always work', async ({
    page,
  }) => {
    test.slow();
    await page.goto('/#/explore');
    const toggle = page.getByRole('switch', { name: 'Show engine and hint arrows' });
    await expect(toggle).toHaveAttribute('aria-checked', 'false');

    // your own right-click arrow and red square work with the switch off
    const board = page.getByTestId('board').first();
    const a = await squareCenter(board, 'e2');
    const b = await squareCenter(board, 'e4');
    await page.mouse.move(a.x, a.y);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(b.x, b.y, { steps: 4 });
    await page.mouse.up({ button: 'right' });
    await expect(page.locator('[data-arrow="e2e4"]')).toHaveCount(1);
    const g = await squareCenter(board, 'g1');
    await page.mouse.click(g.x, g.y, { button: 'right' });
    await expect(page.locator('[data-mark=square]')).toHaveCount(1);

    // hovering the engine's suggestion draws nothing while the switch is off
    await expect(page.getByTestId('rec-engine')).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('rec-engine').hover();
    await expect(page.locator('[data-mark=arrow]')).toHaveCount(1); // only yours

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await page.getByTestId('rec-engine').hover();
    await expect(page.locator('[data-mark=arrow]')).toHaveCount(2);

    // the choice is remembered and is also in Settings
    await page.reload();
    await expect(page.getByRole('switch', { name: 'Show engine and hint arrows' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  test('the Board tab draws the engine arrow only when asked', async ({ page }) => {
    test.slow();
    await page.goto('/#/analysis');
    await expect(page.getByTestId('line-score').first()).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('[data-mark=arrow]')).toHaveCount(0);
    await page.getByRole('switch', { name: 'Show engine and hint arrows' }).click();
    await expect(page.locator('[data-mark=arrow]').first()).toBeVisible();
  });
});
