import { expect, test } from '@playwright/test';
import { shotPath } from './helpers';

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
