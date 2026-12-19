import { expect, test, type Page } from '@playwright/test';
import { getOpening, learnMainLine } from './drillHelpers';
import { shotPath } from './helpers';

const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Write rows straight into the app's IndexedDB (Dexie stores them as plain object stores). */
async function seed(page: Page, rows: Record<string, unknown[]>) {
  await page.evaluate(async (data) => {
    const db: IDBDatabase = await new Promise((res, rej) => {
      const r = indexedDB.open('rookery');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    for (const [store, list] of Object.entries(data)) {
      await new Promise<void>((res, rej) => {
        const tx = db.transaction(store, 'readwrite');
        for (const row of list) tx.objectStore(store).put(row);
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
    }
    db.close();
  }, rows);
}

test.describe('progress dashboard', () => {
  test('a new user sees an empty state with a way forward', async ({ page }) => {
    await page.goto('/#/progress');
    await expect(page.getByRole('heading', { name: 'Progress' })).toBeVisible();
    await expect(page.getByText('Nothing to show yet')).toBeVisible();
    await expect(page.getByTestId('stat-streak')).toContainText('0');
    await expect(page.getByTestId('panel-record')).toContainText('No games yet');
    await expect(page.getByTestId('panel-mistakes')).toContainText('No drill mistakes');
  });

  test('shows streak, mastery, bot record and the openings where mistakes happen', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/progress');
    await expect(page.getByRole('heading', { name: 'Progress' })).toBeVisible();
    const scotch = getOpening('scotch-game');
    let n = scotch.tree;
    const main: string[] = [];
    while (n.children[0]) {
      n = n.children[0];
      main.push(n.san);
    }
    const base = {
      pgn: '',
      startFen: '',
      reason: 'checkmate',
      userSide: 'white',
      openingId: null,
      timeControl: 'none',
      startedAt: 1,
      finishedAt: Date.now(),
      plies: 20,
      hintsUsed: 0,
    };
    await seed(page, {
      activity: [-2, -1, 0, -9].map((o) => ({ day: day(o), lessons: 1, drills: 1, games: 0, reviews: 0 })),
      games: [
        { ...base, result: '1-0', botLevel: 'bot-800' },
        { ...base, result: '1/2-1/2', botLevel: 'bot-800' },
        { ...base, result: '0-1', botLevel: 'bot-800' },
        { ...base, result: '1-0', botLevel: 'bot-400' },
        { ...base, result: '*', botLevel: 'imported' },
      ],
      mistakes: [
        { openingId: 'scotch-game', ply: 5, wrong: 'Nc3', correct: 'Nxd4', at: 1 },
        { openingId: 'scotch-game', ply: 5, wrong: 'Nc3', correct: 'Nxd4', at: 2 },
        { openingId: 'caro-kann', ply: 4, wrong: 'f3', correct: 'Nc3', at: 3 },
      ],
      srsCards: [
        {
          id: `scotch-game:${main.join(' ')}`,
          kind: 'line',
          openingId: 'scotch-game',
          due: Date.now() + 86_400_000 * 9,
          ease: 2.6,
          interval: 25,
          reps: 4,
          streak: 4,
          lapses: 0,
          lastGrade: 5,
          lastReviewed: Date.now(),
          createdAt: Date.now(),
        },
      ],
    });
    await page.reload();
    await expect(page.getByTestId('stat-streak')).toContainText('3'); // today, yesterday, day before; the gap breaks the 9-days-ago day
    await expect(page.getByTestId('stat-streak')).toContainText('practiced today');
    await expect(page.getByTestId('stat-mastered')).toContainText('1');
    await expect(page.getByTestId('stat-games')).toContainText('4'); // the imported game is not counted
    await expect(page.getByTestId('record-bot-800')).toHaveText('1W 1D 1L');
    await expect(page.getByTestId('record-bot-400')).toHaveText('1W 0D 0L');
    const mistakes = page.getByTestId('panel-mistakes');
    await expect(mistakes).toContainText('Scotch Game');
    await expect(mistakes).toContainText('you played Nc3');
    await expect(mistakes).toContainText('the book move is Nxd4');
    await expect(mistakes.locator('li').first()).toContainText('Scotch Game'); // most mistakes first
    // the mastered line lifts the Scotch ring above zero
    await expect(page.getByRole('img', { name: 'Scotch Game mastery' })).not.toContainText('0');
    await page.screenshot({ path: shotPath(9, 'progress-desktop'), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: shotPath(9, 'progress-mobile'), fullPage: true });
  });

  test('the Drill nav item shows a badge when lines are due', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await learnMainLine(page, 'london-system');
    await page.goto('/#/analysis');
    const nav = page.getByRole('navigation', { name: 'Main' }).first();
    await expect(nav.getByRole('link', { name: /Drill/ })).toContainText('1', { timeout: 8000 });
  });
});

const ROUTES = [
  '#/play',
  '#/learn',
  '#/learn/caro-kann',
  '#/drill',
  '#/openings',
  '#/openings/scotch-game',
  '#/openings?tab=explorer',
  '#/review',
  '#/analysis',
  '#/explore',
  '#/progress',
  '#/settings',
];

test.describe('responsive layout', () => {
  for (const width of [390, 768, 1024, 1440]) {
    test(`no horizontal overflow at ${width}px on any screen`, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 900 ? 844 : 900 });
      for (const route of ROUTES) {
        await page.goto(`/${route}`);
        await page.waitForTimeout(350);
        const over = await page.evaluate(() => {
          const main = document.querySelector('main');
          return {
            doc: document.documentElement.scrollWidth - window.innerWidth,
            main: main ? main.scrollWidth - main.clientWidth : 0,
          };
        });
        expect(over.doc, `${route} @${width}: page overflows horizontally`).toBeLessThanOrEqual(1);
        expect(over.main, `${route} @${width}: main overflows horizontally`).toBeLessThanOrEqual(1);
      }
    });
  }

  test('the bottom navigation on phones has the three sections and a settings menu', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/analysis');
    const nav = page.getByRole('navigation', { name: 'Main' }).last();
    for (const name of ['Learn', 'Drill', 'Analyze'])
      await expect(nav.getByRole('link', { name })).toBeVisible();
    await expect(nav.getByRole('link')).toHaveCount(3);
    await expect(nav.getByRole('link', { name: 'Analyze' })).toHaveAttribute('aria-current', 'page');
    await nav.getByRole('button', { name: 'Settings' }).click();
    await expect(page.getByTestId('settings-menu')).toBeVisible();
    await page.getByTestId('all-settings').click();
    await expect(page).toHaveURL(/#\/settings/);
    await expect(page.getByTestId('settings-menu')).toHaveCount(0); // closes after choosing
    // the other screens are tabs inside their section
    await nav.getByRole('link', { name: 'Drill' }).click();
    const tabs = page.getByTestId('section-tabs');
    for (const name of ['Practice', 'Play it out', 'Progress'])
      await expect(tabs.getByRole('link', { name })).toBeVisible();
    await tabs.getByRole('link', { name: 'Progress' }).click();
    await expect(page).toHaveURL(/#\/progress/);
    await expect(nav.getByRole('link', { name: 'Drill' })).toHaveAttribute('aria-current', 'page');
  });
});

test.describe('assets', () => {
  // Catches wrong asset URLs that only show up in the production build (run with PW_PREVIEW=1 as well).
  test('no request fails on any screen, and chess pieces actually load', async ({ page }) => {
    const bad: string[] = [];
    page.on('response', (r) => {
      if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`);
    });
    page.on('pageerror', (e) => bad.push(`pageerror ${e.message}`));
    for (const route of ROUTES) {
      await page.goto(`/${route}`);
      await page.waitForTimeout(500);
    }
    await page.goto('/#/analysis');
    await expect(page.getByTestId('board')).toBeVisible();
    // the white king really has an image: its CSS background resolves and the file loaded
    const loaded = await page.evaluate(async () => {
      const el = document.querySelector('piece.white.king') as HTMLElement | null;
      if (!el) return 'no piece element';
      const m = /url\("?([^")]+)"?\)/.exec(getComputedStyle(el).backgroundImage);
      if (!m) return 'no background image';
      const res = await fetch(m[1]!);
      return res.ok ? 'ok' : `HTTP ${res.status} for ${m[1]}`;
    });
    expect(loaded).toBe('ok');
    expect(bad).toEqual([]);
  });
});

test.describe('accessibility', () => {
  test('skip link, landmarks, page titles and focus rings', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/settings');
    await expect(page).toHaveTitle('Settings · Rookery');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('button', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
    await page.goto('/#/drill');
    await expect(page).toHaveTitle('Drill · Rookery');
    // keyboard focus on a nav link draws a visible outline
    await page.keyboard.press('Tab'); // skip link
    await page.keyboard.press('Tab'); // first nav link
    const outline = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const cs = getComputedStyle(el);
      return { style: cs.outlineStyle, width: parseFloat(cs.outlineWidth) };
    });
    expect(outline.style).not.toBe('none');
    expect(outline.width).toBeGreaterThanOrEqual(2);
    await expect(page.getByRole('navigation', { name: 'Main' }).first()).toBeVisible();
  });

  test('every button, link and field has an accessible name on every screen', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const route of ROUTES) {
      await page.goto(`/${route}`);
      await page.waitForTimeout(500);
      const bad = await page.evaluate(() => {
        const out: string[] = [];
        const named = (el: Element) => {
          const label =
            el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('aria-labelledby');
          const text = (el.textContent ?? '').trim();
          const labeled = (el as HTMLInputElement).labels?.length ? true : false;
          return !!(label || text || labeled);
        };
        document
          .querySelectorAll('button, a[href], [role="button"], [role="tab"], [role="radio"], [role="switch"]')
          .forEach((el) => {
            if (!named(el)) out.push(el.outerHTML.slice(0, 90));
          });
        document.querySelectorAll('input:not([type=hidden]), select, textarea').forEach((el) => {
          if (!named(el) && !el.getAttribute('aria-label')) out.push(el.outerHTML.slice(0, 90));
        });
        document.querySelectorAll('img').forEach((el) => {
          if (!el.hasAttribute('alt')) out.push(el.outerHTML.slice(0, 90));
        });
        return out;
      });
      expect(bad, `${route} has unlabelled controls`).toEqual([]);
    }
  });

  test('moves can be typed instead of dragged (Analysis)', async ({ page }) => {
    await page.goto('/#/analysis');
    const input = page.getByLabel(/Enter a move in algebraic notation/);
    await input.fill('e4');
    await input.press('Enter');
    await expect(page.getByTestId('move-list')).toContainText('e4');
    await input.fill('Qh9');
    await input.press('Enter');
    await expect(page.getByText('"Qh9" is not a legal move here')).toBeVisible();
    await input.fill('e5');
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await expect(page.getByTestId('move-list')).toContainText('e5');
  });

  test("moves can be typed in a game, and the opponent's move is announced to screen readers", async ({
    page,
  }) => {
    await page.goto('/#/play');
    await page.getByRole('radio', { name: /Rookie/ }).click();
    await page.getByRole('button', { name: 'Start game' }).click();
    await expect(page.getByTestId('play-status')).toContainText('Your move');
    const input = page.getByLabel(/Enter a move in algebraic notation/);
    await input.fill('d4');
    await input.press('Enter');
    await expect(page.getByTestId('move-announcer')).toContainText('played', { timeout: 15_000 });
    await expect
      .poll(() => page.getByTestId('move-list').getByRole('button').count(), { timeout: 15_000 })
      .toBe(2);
    await expect(page.getByTestId('move-announcer')).toContainText('Black played');
  });

  test('credits and licenses are shown in Settings', async ({ page }) => {
    await page.goto('/#/settings');
    const credits = page.getByTestId('credits');
    await expect(credits).toContainText('GNU GPL v3');
    await expect(credits).toContainText('Stockfish');
    await expect(credits).toContainText('chess-openings');
    await expect(credits).toContainText('CC0');
  });
});
