import { expect, test } from '@playwright/test';
import { clickMove, shotPath } from './helpers';

const bar = (page: import('@playwright/test').Page) => page.getByTestId('eval-bar');

async function loadFen(page: import('@playwright/test').Page, fen: string) {
  await page.getByRole('tab', { name: 'Load / save' }).click();
  await page.getByLabel('FEN to load').fill(fen);
  await page.getByRole('button', { name: 'Load FEN' }).click();
  await page.getByRole('tab', { name: 'Engine' }).click();
}

test.describe('engine and analysis', () => {
  test('real Stockfish evaluates the start position and shows 3 lines', async ({ page }) => {
    await page.goto('/#/analysis');
    const scores = page.getByTestId('line-score');
    await expect(scores).toHaveCount(3, { timeout: 20_000 });
    await expect(page.getByTestId('engine-lines')).toContainText('depth');
    await expect(page.getByTestId('engine-lines')).toContainText('Stockfish 19');
    // The start position is roughly equal.
    const label = await bar(page).getAttribute('aria-label');
    expect(label).toMatch(/(Calculating|Evaluation): [+−]?0\.\d/);
    await page.screenshot({ path: shotPath(2, 'analysis-engine-desktop') });
  });

  test('mate in one shows M1, and checkmate shows the result', async ({ page }) => {
    await page.goto('/#/analysis');
    await loadFen(page, '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');
    await expect(bar(page)).toHaveAttribute('aria-label', /mate in 1 for White/, { timeout: 20_000 });
    await expect(bar(page)).toContainText('M1');
    // Engine arrows start hidden in Analyze; the switch turns the best-move arrow on.
    await expect(page.locator('[data-mark=arrow]')).toHaveCount(0);
    await page.getByRole('switch', { name: 'Show engine and hint arrows' }).click();
    await expect(page.locator('[data-mark=arrow]').first()).toBeAttached();

    await loadFen(page, '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');
    await page.getByRole('tab', { name: 'Load / save' }).click();
    await page.getByLabel('PGN to load').fill('1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7#');
    await page.getByRole('button', { name: 'Load PGN' }).click();
    await page.getByRole('tab', { name: 'Engine' }).click();
    await expect(bar(page)).toContainText('1-0');
    await expect(page.getByText('Checkmate — white wins')).toBeVisible();
    await page.screenshot({ path: shotPath(2, 'checkmate-desktop') });
  });

  test('scrubbing quickly settles on the right position without errors', async ({ page }) => {
    await page.goto('/#/analysis');
    await page.getByRole('tab', { name: 'Load / save' }).click();
    await page.getByLabel('PGN to load').fill('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6');
    await page.getByRole('button', { name: 'Load PGN' }).click();
    await page.getByRole('tab', { name: 'Engine' }).click();
    for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowLeft');
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('button', { name: 'd6', exact: true })).toHaveAttribute('aria-current', 'true');
    await expect(page.getByTestId('line-score')).toHaveCount(3, { timeout: 20_000 });
    await expect(page.getByTestId('engine-lines')).not.toContainText('engine error');
  });

  test('engine toggle and line count work', async ({ page }) => {
    await page.goto('/#/analysis');
    await expect(page.getByTestId('line-score')).toHaveCount(3, { timeout: 20_000 });
    await page.getByLabel('Number of engine lines').selectOption('1');
    await expect(page.getByTestId('line-score')).toHaveCount(1, { timeout: 20_000 });
    await page.getByRole('switch', { name: 'Engine on' }).click();
    await expect(page.getByTestId('engine-lines')).toHaveCount(0);
  });

  test('clicking an engine line plays its first move', async ({ page }) => {
    await page.goto('/#/analysis');
    await expect(page.getByTestId('line-score')).toHaveCount(3, { timeout: 20_000 });
    await page.getByTestId('engine-lines').getByRole('button').first().click();
    await expect(page.getByTestId('move-list').getByRole('button')).toHaveCount(1);
  });

  test('position editor: clear shows a validation error; start position applies', async ({ page }) => {
    await page.goto('/#/analysis');
    await clickMove(page, 'e2', 'e4');
    await page.getByRole('tab', { name: 'Load / save' }).click();
    await page.getByRole('button', { name: 'Set up position' }).click();
    const dialog = page.getByRole('dialog', { name: 'Set up position' });
    await expect(dialog).toBeVisible();
    await page.screenshot({ path: shotPath(2, 'position-editor-desktop') });
    await dialog.getByRole('button', { name: 'Clear' }).click();
    await dialog.getByRole('button', { name: 'Use position' }).click();
    await expect(dialog.getByRole('alert')).toBeVisible();
    await dialog.getByRole('button', { name: 'Start position' }).click();
    await dialog.getByRole('button', { name: 'Use position' }).click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole('tab', { name: 'Load / save' }).click();
    await expect(page.getByTestId('fen')).toContainText('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR');
  });

  test('invalid FEN and PGN are rejected with a message', async ({ page }) => {
    await page.goto('/#/analysis');
    await page.getByRole('tab', { name: 'Load / save' }).click();
    await page.getByLabel('FEN to load').fill('not a fen');
    await page.getByRole('button', { name: 'Load FEN' }).click();
    await expect(page.getByText('That is not a valid FEN')).toBeVisible();
    await page.getByLabel('PGN to load').fill('1. e4 e4 e4');
    await page.getByRole('button', { name: 'Load PGN' }).click();
    await expect(page.getByText('Could not read that PGN')).toBeVisible();
  });

  test('mobile layout with engine', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/analysis');
    await expect(page.getByTestId('line-score')).toHaveCount(3, { timeout: 20_000 });
    await page.screenshot({ path: shotPath(2, 'analysis-engine-mobile'), fullPage: true });
  });
});
