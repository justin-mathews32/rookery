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

const AFTER_E4_BODY = {
  white: 800,
  draws: 100,
  black: 100,
  opening: { eco: 'B00', name: "King's Pawn Game" },
  moves: [
    {
      uci: 'e7e5',
      san: 'e5',
      averageRating: 1100,
      white: 400,
      draws: 50,
      black: 50,
      opening: { eco: 'C20', name: "King's Pawn Game" },
    },
    {
      uci: 'c7c5',
      san: 'c5',
      averageRating: 1120,
      white: 240,
      draws: 30,
      black: 30,
      opening: { eco: 'B20', name: 'Sicilian Defense' },
    },
    {
      uci: 'e7e6',
      san: 'e6',
      averageRating: 1090,
      white: 160,
      draws: 20,
      black: 20,
      opening: { eco: 'C00', name: 'French Defense' },
    },
  ],
};

async function mockExplorer(
  page: import('@playwright/test').Page,
  body: unknown = AFTER_E4_BODY,
  status = 200,
  seen: string[] = [],
) {
  await page.route('https://explorer.lichess.ovh/**', (route) => {
    seen.push(route.request().url());
    return route.fulfill({
      status,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*', ...(status === 429 ? { 'retry-after': '120' } : {}) },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    });
  });
}
const withToken = (page: import('@playwright/test').Page) =>
  page.addInitScript(() => localStorage.setItem('rookery.lichessToken', 'lip_faketokenforthetest'));

test.describe('opponent replies with real percentages', () => {
  test('lists each reply with its share and game count, and the rating filter changes the request', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const seen: string[] = [];
    await withToken(page);
    await mockExplorer(page, AFTER_E4_BODY, 200, seen);
    await page.goto('/#/explore');
    await clickMove(page, 'e2', 'e4');
    const rows = page.getByTestId('reply-row');
    await expect(rows).toHaveCount(3);
    await expect(rows.first()).toHaveAttribute('data-san', 'e5');
    await expect(rows.first().getByTestId('reply-pct')).toHaveText('50%'); // 500 of 1000 games, computed from the counts
    await expect(rows.nth(1).getByTestId('reply-pct')).toHaveText('30%');
    await expect(rows.first()).toContainText('500 games');
    await expect(page.getByTestId('replies-source')).toContainText('1,000 real Lichess games');
    await expect(page.getByTestId('replies-source')).toContainText('Club (1000–1399)');
    await page.screenshot({ path: shotPath(12, 'replies-desktop') });

    await page.getByLabel('Rating range').selectOption('advanced');
    await expect(page.getByTestId('replies-source')).toContainText('Advanced (1800–2199)');
    expect(seen.some((u) => new URL(u).searchParams.get('ratings') === '1800,2000')).toBe(true);
    expect(seen.some((u) => new URL(u).searchParams.get('ratings') === '1000,1200')).toBe(true);

    // Clicking a reply plays it for the opponent.
    await rows.first().click();
    await expect(page.getByTestId('move-list')).toContainText('e5');
  });

  test('a position with no games says so instead of inventing numbers', async ({ page }) => {
    await withToken(page);
    await mockExplorer(page, { white: 0, draws: 0, black: 0, moves: [] });
    await page.goto('/#/explore');
    await clickMove(page, 'a2', 'a3');
    await expect(page.getByTestId('replies-empty')).toContainText('No games');
    await expect(page.getByTestId('reply-row')).toHaveCount(0);
  });

  test('without a token: shipped numbers for book positions (labelled), a plain message elsewhere', async ({
    page,
  }) => {
    await page.goto('/#/explore');
    // The start position is in the bundled data.
    await expect(page.getByTestId('replies-note')).toContainText('Add your Lichess token');
    await expect(page.getByTestId('replies-source')).toContainText('bundled data');
    await expect(page.getByTestId('reply-row').first()).toHaveAttribute('data-san', 'e4');
    // A position outside the book has nothing: no numbers, and a link to Settings.
    for (const [f, t] of [
      ['a2', 'a3'],
      ['a7', 'a6'],
      ['b2', 'b3'],
      ['b7', 'b6'],
    ] as const)
      await clickMove(page, f, t);
    await expect(page.getByTestId('replies-unavailable')).toContainText('Add your Lichess token');
    await expect(
      page.getByTestId('replies-unavailable').getByRole('link', { name: 'Open Settings' }),
    ).toBeVisible();
    await expect(page.getByTestId('reply-row')).toHaveCount(0);
  });

  test('when Lichess says "too many requests" the panel says so, and there are no made-up numbers', async ({
    page,
  }) => {
    await withToken(page);
    await mockExplorer(page, '', 429);
    await page.goto('/#/explore');
    await clickMove(page, 'a2', 'a3');
    await expect(page.getByTestId('replies-unavailable')).toContainText('asked us to slow down');
    await expect(page.getByTestId('reply-row')).toHaveCount(0);
  });

  test('practice mode: the opponent answers with a reply taken from the real games', async ({ page }) => {
    await withToken(page);
    await mockExplorer(page, {
      white: 100,
      draws: 0,
      black: 0,
      moves: [{ uci: 'e7e5', san: 'e5', white: 100, draws: 0, black: 0 }],
    });
    await page.goto('/#/explore');
    await page.getByRole('radio', { name: 'Practice my side' }).click();
    await clickMove(page, 'e2', 'e4');
    await expect(page.getByTestId('move-list')).toContainText('e5', { timeout: 10_000 });
    await expect(page.getByTestId('opening-name')).toContainText("King's Pawn");
  });
});

test.describe('move check with Stockfish', () => {
  test('a good move is rated by the engine and compared with real games; a blunder is called out and explained', async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width: 1440, height: 900 });
    await withToken(page);
    await mockExplorer(page, {
      white: 1000,
      draws: 100,
      black: 900,
      opening: { eco: 'A00', name: 'Start' },
      moves: [
        { uci: 'e2e4', san: 'e4', averageRating: 1150, white: 520, draws: 50, black: 430 },
        { uci: 'd2d4', san: 'd4', averageRating: 1160, white: 300, draws: 30, black: 270 },
      ],
    });
    await page.goto('/#/explore');
    await clickMove(page, 'e2', 'e4');
    const card = page.getByTestId('move-check');
    await expect(page.getByTestId('move-check-ready')).toBeVisible({ timeout: 30_000 });
    const good = await page.getByTestId('move-check-ready').getAttribute('data-class');
    expect(['great', 'best', 'excellent', 'good']).toContain(good);
    await expect(page.getByTestId('move-check-popularity')).toContainText('played in 63% of games');
    await expect(page.getByTestId('move-check-popularity')).toContainText('most popular move');
    await expect(page.getByTestId('move-check-aims')).toContainText('centre');
    await expect(card).toContainText('depth');
    await page.screenshot({ path: shotPath(12, 'move-check-good-desktop') });

    // A real blunder: 1.f3 e5 2.g4?? Qh4#
    await page.getByTestId('explore-reset').click();
    await clickMove(page, 'f2', 'f3');
    await clickMove(page, 'e7', 'e5');
    await clickMove(page, 'g2', 'g4');
    await expect(page.getByTestId('move-check-ready')).toHaveAttribute('data-class', 'blunder', {
      timeout: 30_000,
    });
    await expect(page.getByTestId('move-check-label')).toHaveText('Blunder');
    await expect(page.getByTestId('move-check-gives-up')).toContainText('winning chance drops');
    await expect(card).toContainText('Stockfish prefers');
    await expect(page.getByTestId('move-check-popularity')).toContainText('rare');
    await page.screenshot({ path: shotPath(12, 'move-check-blunder-desktop') });
  });

  test('without explorer numbers the check still runs but says the popularity is unavailable', async ({
    page,
  }) => {
    test.slow();
    await page.goto('/#/explore');
    // The start position is covered by the data shipped with the site; one move later nothing covers it.
    await clickMove(page, 'a2', 'a3');
    await clickMove(page, 'a7', 'a6');
    await expect(page.getByTestId('move-check-ready')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('move-check-popularity')).toContainText('unavailable');
  });
});

test.describe('best next move and the edge of theory', () => {
  const START_BODY = {
    white: 1000,
    draws: 100,
    black: 900,
    opening: { eco: 'A00', name: 'Start' },
    moves: [
      { uci: 'e2e4', san: 'e4', averageRating: 1150, white: 520, draws: 50, black: 430 },
      { uci: 'a2a3', san: 'a3', averageRating: 1100, white: 30, draws: 3, black: 27 },
    ],
  };

  test('shows Stockfish’s choice next to the most popular move, and how they compare', async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 1440, height: 900 });
    await withToken(page);
    // Make a3 the most popular, so the two cards must differ.
    await mockExplorer(page, {
      ...START_BODY,
      moves: [
        { uci: 'a2a3', san: 'a3', averageRating: 1100, white: 800, draws: 30, black: 270 },
        { uci: 'e2e4', san: 'e4', averageRating: 1150, white: 60, draws: 5, black: 35 },
      ],
    });
    await page.goto('/#/explore');
    await expect(page.getByTestId('rec-engine')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('rec-engine')).toContainText('Stockfish');
    await expect(page.getByTestId('rec-engine').getByText('What it does')).toBeVisible();
    const popular = page.getByTestId('rec-popular');
    await expect(popular).toBeVisible();
    await expect(popular).toHaveAttribute('data-san', 'a3');
    await expect(popular).toContainText('Club (1000–1399)');
    await expect(page.getByTestId('popular-vs-engine')).toContainText(/Stockfish/);
    await page.screenshot({ path: shotPath(12, 'recommend-desktop') });
    // "Play it" plays the suggestion.
    await page
      .getByTestId('rec-engine')
      .getByRole('button', { name: /Play it/ })
      .click();
    await expect(page.getByTestId('move-list')).toBeVisible();
  });

  test('when Stockfish and the crowd agree it says so once', async ({ page }) => {
    test.slow();
    await withToken(page);
    await mockExplorer(page, START_BODY);
    await page.goto('/#/explore');
    await expect(page.getByTestId('rec-engine')).toBeVisible({ timeout: 30_000 });
    const top = (await page.getByTestId('rec-engine').getAttribute('data-san'))!;
    const uci: Record<string, string> = { e4: 'e2e4', d4: 'd2d4', Nf3: 'g1f3', c4: 'c2c4' };
    expect(Object.keys(uci)).toContain(top);
    // Now the crowd's favourite is exactly the engine's choice. A different rating range forces a fresh lookup.
    await page.unroute('https://explorer.lichess.ovh/**');
    await mockExplorer(page, {
      white: 1000,
      draws: 0,
      black: 0,
      moves: [
        { uci: uci[top]!, san: top, white: 900, draws: 0, black: 0 },
        { uci: 'a2a3', san: 'a3', white: 100, draws: 0, black: 0 },
      ],
    });
    await page.getByLabel('Rating range').selectOption('intermediate');
    await expect(page.getByTestId('agree-note')).toContainText(top);
    await expect(page.getByTestId('rec-popular')).toHaveCount(0);
  });

  test('past the game database it says so and switches to engine-only analysis', async ({ page }) => {
    test.slow();
    await withToken(page);
    await mockExplorer(page, { white: 0, draws: 0, black: 0, moves: [] });
    await page.goto('/#/explore');
    await clickMove(page, 'a2', 'a3');
    await expect(page.getByTestId('theory-status')).toHaveAttribute('data-kind', 'out');
    await expect(page.getByTestId('theory-card')).toContainText('Left known theory');
    await expect(page.getByTestId('engine-only-note')).toContainText('Engine-only analysis');
    await expect(page.getByTestId('rec-engine')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('rec-popular')).toHaveCount(0);
  });

  test('practice mode beyond the database: Stockfish plays the opponent’s reply and the page says so', async ({
    page,
  }) => {
    test.slow();
    await withToken(page);
    await mockExplorer(page, { white: 0, draws: 0, black: 0, moves: [] });
    await page.goto('/#/explore');
    await page.getByRole('radio', { name: 'Practice my side' }).click();
    await clickMove(page, 'e2', 'e4');
    await expect(page.getByTestId('practice-engine-reply')).toContainText('Stockfish');
    await expect
      .poll(async () => await page.getByTestId('move-list').getByRole('button').count(), { timeout: 30_000 })
      .toBe(2);
  });

  test('if the engine cannot run, no suggestion is made up', async ({ page }) => {
    await page.route('**/engine/stockfish-lite-single.js', (route) => route.abort());
    await page.goto('/#/explore');
    await expect(page.getByTestId('recommend-error')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('rec-engine')).toHaveCount(0);
  });
});

test.describe('review mode for explored positions', () => {
  test('a position can be saved from Explore, survives a reload, and is practised in Drill', async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width: 1440, height: 900 });
    await withToken(page);
    await mockExplorer(page, {
      white: 1000,
      draws: 0,
      black: 0,
      moves: [{ uci: 'a2a3', san: 'a3', white: 900, draws: 0, black: 0 }],
    });
    await page.goto('/#/explore');
    await expect(page.getByTestId('rec-engine')).toBeVisible({ timeout: 30_000 });
    const top = (await page.getByTestId('rec-engine').getAttribute('data-san'))!;
    const squares: Record<string, [string, string]> = {
      e4: ['e2', 'e4'],
      d4: ['d2', 'd4'],
      Nf3: ['g1', 'f3'],
      c4: ['c2', 'c4'],
    };
    expect(Object.keys(squares)).toContain(top);

    await expect(page.getByTestId('save-position')).toBeEnabled();
    await page.getByTestId('save-position').click();
    await expect(page.getByTestId('saved-note')).toContainText('Saved for review');
    await page.reload();
    await expect(page.getByTestId('saved-note')).toContainText('Saved for review');
    await page.screenshot({ path: shotPath(12, 'save-to-review-desktop') });

    await page.goto('/#/drill');
    await expect(page.getByTestId('saved-count')).toHaveText('1');
    await expect(page.getByTestId('saved-due')).toContainText('1 due');
    await expect(page.getByTestId('due-count')).toHaveText('1'); // it is part of today's review too
    await page.getByRole('button', { name: 'Practice saved positions' }).click();
    await expect(page.getByTestId('drill-status')).toContainText('Find the best move');

    await clickMove(page, 'h2', 'h3'); // not a recommended move
    await expect(page.getByTestId('drill-status')).toContainText('not one of the moves Stockfish recommends');
    await expect(page.getByTestId('drill-status').getByTestId('why-move')).toContainText('Stockfish');
    const [from, to] = squares[top]!;
    await clickMove(page, from, to);
    await expect(page.getByTestId('item-result')).toBeVisible({ timeout: 10_000 });
    await page.getByRole('button', { name: 'Finish session' }).click();

    await page.getByRole('button', { name: 'Back to drills' }).click();
    await expect(page.getByTestId('saved-due')).toContainText('0 due'); // reviewed, due again later

    // Removing it from Explore takes it out of review.
    await page.goto('/#/explore');
    await page.getByRole('button', { name: 'Remove' }).click();
    await page.goto('/#/drill');
    await expect(page.getByTestId('saved-count')).toHaveText('0');
  });
});

test.describe('punishing common mistakes', () => {
  test('a popular reply that Stockfish calls a blunder is flagged, with the move that punishes it', async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width: 1440, height: 900 });
    await withToken(page);
    // After 1.f3 e5 White to move: the crowd mostly plays 2.e4, but 40% play 2.g4?? which allows Qh4#.
    await mockExplorer(page, {
      white: 1000,
      draws: 0,
      black: 0,
      moves: [
        { uci: 'e2e4', san: 'e4', white: 600, draws: 0, black: 0 },
        { uci: 'g2g4', san: 'g4', white: 400, draws: 0, black: 0 },
      ],
    });
    await page.goto('/#/explore');
    await clickMove(page, 'f2', 'f3');
    await clickMove(page, 'e7', 'e5');
    const punish = page.getByTestId('punish');
    await expect(punish).toBeVisible({ timeout: 40_000 });
    await expect(punish).toContainText('40%');
    await expect(punish).toContainText('g4');
    await expect(punish).toContainText('blunder');
    await expect(punish).toContainText('Qh4#');
    // The reply to the last move (2...e5) is judged against real games for the position before it, even though it was reached in a hurry.
    await expect(page.getByTestId('move-check-popularity')).not.toContainText('unavailable');
    await expect(
      page.locator('[data-testid="reply-row"][data-san="g4"] [data-testid="reply-level"]'),
    ).toContainText('Blunder');
    await expect(
      page.locator('[data-testid="reply-row"][data-san="e4"] [data-testid="reply-level"]'),
    ).toHaveCount(0);
    await page.screenshot({ path: shotPath(12, 'punish-desktop') });

    // The punishment can be kept for review: Black to move after 2.g4, answer Qh4#.
    await page.getByTestId('save-punishment').click();
    await expect(page.getByText(/In review you will punish g4/)).toBeVisible({ timeout: 15_000 });
    await page.goto('/#/drill');
    await expect(page.getByTestId('saved-count')).toHaveText('1');
  });

  test('no mistake callout when the popular replies are all fine', async ({ page }) => {
    test.slow();
    await withToken(page);
    await mockExplorer(page, {
      white: 1000,
      draws: 0,
      black: 0,
      moves: [
        { uci: 'e7e5', san: 'e5', white: 600, draws: 0, black: 0 },
        { uci: 'c7c5', san: 'c5', white: 400, draws: 0, black: 0 },
      ],
    });
    await page.goto('/#/explore');
    await clickMove(page, 'e2', 'e4');
    await expect(page.getByTestId('reply-row')).toHaveCount(2);
    await expect(page.getByTestId('rec-engine')).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(6000); // time for the replies to be judged
    await expect(page.getByTestId('punish')).toHaveCount(0);
  });
});
