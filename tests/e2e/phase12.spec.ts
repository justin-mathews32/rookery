import { expect, test } from '@playwright/test';
import { clickMove, shotPath } from './helpers';

const BODY = {
  white: 600,
  draws: 100,
  black: 300,
  opening: { eco: 'B00', name: "King's Pawn Game" },
  moves: [
    {
      uci: 'e2e4',
      san: 'e4',
      averageRating: 1150,
      white: 500,
      draws: 80,
      black: 220,
      opening: { eco: 'B00', name: "King's Pawn Game" },
    },
  ],
};

test.describe('Lichess explorer settings', () => {
  test('the token box saves to this browser only, the test button reports the result, and the token can be removed', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    let sawAuth = '';
    await page.route('https://explorer.lichess.ovh/**', async (route) => {
      sawAuth = route.request().headers()['authorization'] ?? '';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify(BODY),
      });
    });
    await page.goto('/#/settings');
    const box = page.getByTestId('explorer-settings');
    await expect(box).toBeVisible();
    await expect(box.getByRole('button', { name: 'Test connection' })).toHaveCount(0);

    await box.getByLabel('Lichess token').fill('not a token');
    await box.getByRole('button', { name: 'Save token' }).click();
    await expect(page.getByTestId('token-note')).toContainText('does not look like a token');

    await box.getByLabel('Lichess token').fill('lip_faketokenforthetest');
    await box.getByRole('button', { name: 'Save token' }).click();
    await expect(page.getByTestId('token-saved')).toBeVisible();
    // Kept in localStorage only: not in the saved settings.
    const stored = await page.evaluate(() => ({
      token: localStorage.getItem('rookery.lichessToken'),
      settings: localStorage.getItem('rookery.settings.v1') ?? '',
    }));
    expect(stored.token).toBe('lip_faketokenforthetest');
    expect(stored.settings).not.toContain('lip_');

    await box.getByRole('button', { name: 'Test connection' }).click();
    await expect(page.getByTestId('token-note')).toContainText('Connected. 1,000 games');
    expect(sawAuth).toBe('Bearer lip_faketokenforthetest');
    await page.screenshot({ path: shotPath(12, 'explorer-settings-desktop') });

    await box.getByRole('button', { name: 'Remove token' }).click();
    await expect(box.getByLabel('Lichess token')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('rookery.lichessToken'))).toBeNull();
  });

  test('says so plainly when Lichess rejects the token or is unreachable, and never shows numbers then', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('rookery.lichessToken', 'lip_rejectedtoken00'));
    await page.route('https://explorer.lichess.ovh/**', (route) => route.fulfill({ status: 401, body: '' }));
    await page.goto('/#/settings');
    await page.getByRole('button', { name: 'Test connection' }).click();
    await expect(page.getByTestId('token-note')).toContainText('did not accept your token');

    await page.unroute('https://explorer.lichess.ovh/**');
    await page.route('https://explorer.lichess.ovh/**', (route) => route.abort('failed'));
    await page.getByRole('button', { name: 'Test connection' }).click();
    await expect(page.getByTestId('token-note')).toContainText('Could not reach Lichess');
  });

  test('the rating range choice is remembered', async ({ page }) => {
    await page.goto('/#/settings');
    await page.getByLabel('Rating range').selectOption('advanced');
    await page.reload();
    await expect(page.getByLabel('Rating range')).toHaveValue('advanced');
  });
});

test.describe('Explore page', () => {
  test('you can move both sides, and the card says where the position stands in opening theory', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/explore');
    await expect(page.getByTestId('opening-name')).toHaveText('Starting position');
    await clickMove(page, 'e2', 'e4');
    await expect(page.getByTestId('opening-name')).toContainText("King's Pawn");
    await expect(page.getByTestId('theory-card')).toContainText('In opening theory');
    await clickMove(page, 'e7', 'e5'); // the opponent's move, moved by you
    await expect(page.getByTestId('move-list')).toContainText('e5');
    await page.screenshot({ path: shotPath(12, 'explore-desktop') });

    // Wander off the named openings.
    for (const [f, t] of [
      ['a2', 'a3'],
      ['a7', 'a6'],
      ['h2', 'h3'],
      ['h7', 'h6'],
      ['b2', 'b3'],
      ['b7', 'b6'],
    ] as const)
      await clickMove(page, f, t);
    await expect(page.getByTestId('theory-card')).toContainText('Past the named openings');
  });

  test('practice mode only lets you move your own side', async ({ page }) => {
    await page.goto('/#/explore');
    await page.getByRole('radio', { name: 'Practice my side' }).click();
    await page.getByRole('radio', { name: 'Black' }).click();
    await expect(page.locator('.rk-board.orientation-black')).toHaveCount(1);
    // It is White's turn and you play Black, so a White piece must not move.
    await clickMove(page, 'e2', 'e4', 'black');
    await expect(page.getByTestId('move-list')).toHaveCount(0);
    await page.getByRole('radio', { name: 'Explore both sides' }).click();
    await clickMove(page, 'e2', 'e4', 'black');
    await expect(page.getByTestId('move-list')).toContainText('e4');
    await page.getByTestId('explore-reset').click();
    await expect(page.getByTestId('opening-name')).toHaveText('Starting position');
  });
});
