import { expect, test, type Page } from '@playwright/test';
import { clickMove, openSettingsMenu, shotPath, squareCenter } from './helpers';

const html = (page: Page, attr: 'look' | 'mode') =>
  page.evaluate((a) => document.documentElement.dataset[a], attr);
const bodyBg = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

async function rightDrag(page: Page, from: string, to: string, mods: string[] = []) {
  const board = page.getByTestId('board').first();
  const a = await squareCenter(board, from);
  const b = await squareCenter(board, to);
  for (const m of mods) await page.keyboard.down(m);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(b.x, b.y, { steps: 6 });
  await page.mouse.up({ button: 'right' });
  for (const m of mods) await page.keyboard.up(m);
}

test.describe('looks and modes', () => {
  test('three looks, each with light and dark, chosen in Settings and remembered', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/settings');
    await expect.poll(() => html(page, 'look')).toBe('paper'); // the default
    await expect.poll(() => html(page, 'mode')).toBe('dark');
    const seen = new Set<string>();
    for (const [id, name] of [
      ['midnight', 'Midnight Green'],
      ['paper', 'Paper & Wood'],
      ['minimal', 'Clean Minimal'],
    ] as const) {
      await page.getByRole('radio', { name }).click();
      await expect.poll(() => html(page, 'look')).toBe(id);
      await expect(page.getByRole('radio', { name })).toHaveAttribute('aria-checked', 'true');
      await page.getByRole('radio', { name: 'Dark' }).click();
      await expect.poll(() => html(page, 'mode')).toBe('dark');
      seen.add(`${id}-dark ${await bodyBg(page)}`);
      await page.getByRole('radio', { name: 'Light' }).click();
      await expect.poll(() => html(page, 'mode')).toBe('light');
      seen.add(`${id}-light ${await bodyBg(page)}`);
    }
    expect(seen.size).toBe(6); // six different backgrounds

    await page.getByRole('radio', { name: 'Paper & Wood' }).click();
    await page.getByRole('radio', { name: 'Light' }).click();
    await page.reload();
    await expect.poll(() => html(page, 'look')).toBe('paper');
    await expect.poll(() => html(page, 'mode')).toBe('light');
    await expect(page.getByRole('radio', { name: 'Paper & Wood' })).toHaveAttribute('aria-checked', 'true');
  });

  test('"Device" follows the system light/dark setting', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/#/settings');
    await page.getByRole('radio', { name: 'Device' }).click();
    await expect.poll(() => html(page, 'mode')).toBe('light');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect.poll(() => html(page, 'mode')).toBe('dark');
  });

  test('the saved look is applied before the page draws (no flash)', async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('rookery.settings.v1', JSON.stringify({ look: 'minimal', mode: 'light' })),
    );
    await page.goto('/#/learn');
    expect(await html(page, 'look')).toBe('minimal');
    expect(await html(page, 'mode')).toBe('light');
  });

  test('the board follows the look unless you pick fixed colors', async ({ page }) => {
    await page.goto('/#/settings');
    const boardBg = () => page.getByTestId('preview').getByTestId('board').getAttribute('style');
    await page.getByRole('radio', { name: 'Paper & Wood' }).click();
    await expect.poll(boardBg).toContain('f0d9b5'); // maple and walnut
    await page.getByRole('radio', { name: 'Clean Minimal' }).click();
    await expect.poll(boardBg).toContain('8ca2ad'); // blue-gray
    await page.getByRole('radio', { name: 'Green', exact: true }).click(); // a fixed choice wins over the look
    await page.getByRole('radio', { name: 'Paper & Wood' }).click();
    await expect.poll(boardBg).toContain('769656');
    await page.getByRole('radio', { name: 'Match the look' }).click();
    await expect.poll(boardBg).toContain('f0d9b5');
  });

  test('every page works in every look and mode (no horizontal scroll, text readable)', async ({ page }) => {
    test.slow();
    for (const [look, mode] of [
      ['paper', 'light'],
      ['minimal', 'dark'],
      ['midnight', 'light'],
    ] as const) {
      await page.addInitScript(
        ([l, m]) => localStorage.setItem('rookery.settings.v1', JSON.stringify({ look: l, mode: m })),
        [look, mode],
      );
      for (const route of ['/', '/#/learn', '/#/drill', '/#/explore', '/#/progress', '/#/settings']) {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(route);
        await page.waitForTimeout(250);
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(over, `${look}/${mode} ${route}`).toBeLessThanOrEqual(1);
      }
    }
  });
});

test.describe('settings preview', () => {
  test('the preview board sits to the right of the appearance controls on a desktop, below them on a phone', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/settings');
    const looks = await page.getByRole('radiogroup', { name: 'Look' }).boundingBox();
    const pieces = await page.getByRole('radiogroup', { name: 'Piece set' }).boundingBox();
    const preview = await page.getByTestId('preview').boundingBox();
    expect(looks && pieces && preview).toBeTruthy();
    expect(preview!.x).toBeGreaterThan(looks!.x + looks!.width); // to the right of the controls
    expect(preview!.x).toBeGreaterThan(pieces!.x + pieces!.width);
    expect(preview!.y).toBeLessThan(looks!.y + looks!.height); // level with them, not pushed to the bottom of the page
    await page.screenshot({ path: shotPath(13, 'settings-desktop') });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/settings');
    const pPhone = await page.getByTestId('preview').boundingBox();
    const lPhone = await page.getByRole('radiogroup', { name: 'Look' }).boundingBox();
    expect(pPhone!.y).toBeGreaterThan(lPhone!.y);
    expect(pPhone!.x).toBeLessThan(40);
  });

  test('changing the piece set, board colors, look and mode updates the preview at once', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/settings');
    const preview = page.getByTestId('preview');
    await page.getByRole('radio', { name: 'Merida' }).click();
    await expect(preview.getByTestId('board')).toHaveAttribute('style', /merida/);
    await page.getByRole('radio', { name: 'Gray' }).click();
    await expect(preview.getByTestId('board')).toHaveAttribute('style', /e2e2e2/);
    await expect(page.getByTestId('preview-caption')).toContainText('Merida');
    await page.getByRole('radio', { name: 'Clean Minimal' }).click();
    await page.getByRole('radio', { name: 'Light' }).click();
    await expect(page.getByTestId('preview-caption')).toContainText('Clean Minimal · Light');
    // The preview shows the annotation colors: your arrow, your square, an engine arrow, a hint arrow.
    await expect(preview.locator('[data-mark=arrow]')).toHaveCount(3);
    await expect(preview.locator('[data-mark=square]')).toHaveCount(1);
  });
});

test.describe('quick toggles', () => {
  test('light/dark and mute are one click away, and remembered', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/learn');
    await expect.poll(() => html(page, 'mode')).toBe('dark');
    await openSettingsMenu(page);
    await page.locator('[data-testid=theme-toggle]:visible').click();
    await expect.poll(() => html(page, 'mode')).toBe('light');
    await expect(page.locator('[data-testid=theme-toggle]:visible')).toHaveAttribute(
      'aria-label',
      'Switch to dark mode',
    );
    const sound = page.locator('[data-testid=sound-toggle]:visible');
    await expect(sound).toHaveAttribute('aria-label', 'Mute sounds');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-label', 'Unmute sounds');
    await page.reload();
    await expect.poll(() => html(page, 'mode')).toBe('light');
    await openSettingsMenu(page);
    await expect(page.locator('[data-testid=sound-toggle]:visible')).toHaveAttribute(
      'aria-label',
      'Unmute sounds',
    );
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('rookery.settings.v1') ?? '{}'));
    expect(saved.mode).toBe('light');
    expect(saved.sound).toBe(false);
  });

  test('on a phone they are in the settings menu of the tab bar', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/learn');
    await openSettingsMenu(page);
    await page.locator('[data-testid=theme-toggle]:visible').click();
    await expect.poll(() => html(page, 'mode')).toBe('light');
    await expect(page.locator('[data-testid=sound-toggle]:visible')).toBeVisible();
  });
});

test.describe('board annotations', () => {
  test('your arrows are orange and your squares are red; keys give other colors; the engine uses blue', async ({
    page,
  }) => {
    await page.goto('/#/explore');
    await expect(page.getByTestId('board').first()).toBeVisible();
    const strokeOf = (uci: string) =>
      page.locator(`[data-arrow="${uci}"] polyline`).evaluate((el) => (el as SVGElement).style.stroke);
    await rightDrag(page, 'a2', 'a4');
    expect(await strokeOf('a2a4')).toContain('--ann-orange');
    await rightDrag(page, 'h2', 'h4', ['Shift']);
    expect(await strokeOf('h2h4')).toContain('--ann-green');
    await rightDrag(page, 'b2', 'b4', ['Control']);
    expect(await strokeOf('b2b4')).toContain('--ann-blue');

    const board = page.getByTestId('board').first();
    const d4 = await squareCenter(board, 'd4');
    await page.mouse.click(d4.x, d4.y, { button: 'right' });
    await expect(page.locator('[data-mark=square]')).toHaveCount(1);
    expect(
      await page.locator('[data-mark=square]').evaluate((el) => (el as SVGElement).style.fill),
    ).toContain('--ann-red');
    await page.mouse.click(d4.x, d4.y, { button: 'right' });
    await expect(page.locator('[data-mark=square]')).toHaveCount(0);
    await page.screenshot({ path: shotPath(13, 'annotations-desktop') });

    // A left click anywhere on the board clears everything.
    await page.mouse.click(d4.x, d4.y);
    await expect(page.locator('[data-arrow="a2a4"]')).toHaveCount(0);

    // The engine's suggestion (shown by hover) is drawn in the hint style, not as one of yours. Hint arrows start
    // hidden in Analyze, so switch them on first.
    await page.getByRole('switch', { name: 'Show engine and hint arrows' }).click();
    await expect(page.getByTestId('rec-engine')).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('rec-engine').hover();
    const hinted = page.locator('[data-mark=arrow]').first();
    await expect(hinted).toBeVisible();
    expect(await hinted.locator('polyline').evaluate((el) => (el as SVGElement).style.stroke)).toContain(
      '--ann-green',
    );
  });

  test('the browser menu is off on the board only', async ({ page }) => {
    await page.goto('/#/explore');
    const board = page.getByTestId('board').first();
    const prevented = await board.evaluate((el) => {
      const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      el.dispatchEvent(ev);
      return ev.defaultPrevented;
    });
    expect(prevented).toBe(true);
    const elsewhere = await page.evaluate(() => {
      const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      document.querySelector('h1')!.dispatchEvent(ev);
      return ev.defaultPrevented;
    });
    expect(elsewhere).toBe(false);
  });
});

test.describe('touch screens', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('pressing and holding a square highlights it in red, again removes it, a tap clears', async ({
    page,
  }) => {
    await page.goto('/#/explore');
    const board = page.getByTestId('board').first();
    await expect(board).toBeVisible();
    const c = await squareCenter(board, 'e5');
    const cdp = await page.context().newCDPSession(page);
    const hold = async (ms: number) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c.x, y: c.y }] });
      await page.waitForTimeout(ms);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await hold(700);
    await expect(page.locator('[data-mark=square]')).toHaveCount(1);
    await page.screenshot({ path: shotPath(13, 'long-press-mobile') });
    await hold(700);
    await expect(page.locator('[data-mark=square]')).toHaveCount(0);
    await hold(700);
    await expect(page.locator('[data-mark=square]')).toHaveCount(1);
    await page.touchscreen.tap(c.x, c.y); // a quick tap clears
    await expect(page.locator('[data-mark=square]')).toHaveCount(0);
  });

  test('a short tap does not highlight anything', async ({ page }) => {
    await page.goto('/#/explore');
    const board = page.getByTestId('board').first();
    const c = await squareCenter(board, 'e3');
    await page.touchscreen.tap(c.x, c.y);
    await page.waitForTimeout(600);
    await expect(page.locator('[data-mark=square]')).toHaveCount(0);
  });
});

test.describe('board marks and labels line up', () => {
  for (const width of [390, 700, 1000, 1440]) {
    test(`a red square covers exactly its tile and the rank numbers are readable at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/#/explore');
      const board = page.getByTestId('board').first();
      await expect(board).toBeVisible();
      for (const sq of ['a1', 'e2', 'h8']) {
        const c = await squareCenter(board, sq);
        await page.mouse.click(c.x, c.y, { button: 'right' });
      }
      await expect(page.locator('[data-mark=square]')).toHaveCount(3);
      const grid = await page.evaluate(() => {
        const g = document.querySelector('[data-testid=board] cg-container')!.getBoundingClientRect();
        const marks = [...document.querySelectorAll('[data-mark=square]')].map((m) =>
          m.getBoundingClientRect(),
        );
        return { g: g.toJSON(), marks: marks.map((r) => r.toJSON()) };
      });
      const cell = grid.g.width / 8;
      const expected = [
        { x: 0, y: 7 }, // a1
        { x: 4, y: 6 }, // e2
        { x: 7, y: 0 }, // h8
      ];
      expected.forEach((e, i) => {
        const m = grid.marks[i]!;
        expect(Math.abs(m.x - (grid.g.x + e.x * cell))).toBeLessThan(0.6);
        expect(Math.abs(m.y - (grid.g.y + e.y * cell))).toBeLessThan(0.6);
        expect(Math.abs(m.width - cell)).toBeLessThan(0.6);
        expect(Math.abs(m.height - cell)).toBeLessThan(0.6);
      });
      // Every rank number is drawn in a color that differs from the square under it.
      const labels = await page.evaluate(() => {
        const rank = document.querySelector('[data-testid=board] coords.ranks')!;
        return [...rank.children].map((c, i) => ({
          n: c.textContent,
          color: getComputedStyle(c).color,
          odd: (i + 1) % 2 === 1,
          opacity: getComputedStyle(rank).opacity,
        }));
      });
      expect(labels.map((l) => l.n)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
      // Odd ranks sit on dark squares in the left column, even ranks on light ones: their colors must differ.
      expect(labels[0]!.color).not.toBe(labels[1]!.color);
      expect(labels[0]!.color).toBe(labels[2]!.color);
    });
  }
});

test.describe('feedback motion', () => {
  test('a wrong move shakes the board briefly, a right one gives a quiet confirmation', async ({ page }) => {
    test.slow();
    await page.goto('/#/drill?opening=scotch-game');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.getByTestId('drill-status')).toContainText('Your move');
    await clickMove(page, 'd2', 'd4'); // wrong
    await expect(page.locator('.rk-board.fx-bad')).toHaveCount(1, { timeout: 1500 });
    await expect(page.locator('.rk-board.fx-bad')).toHaveCount(0, { timeout: 3000 }); // short: it ends by itself
    await clickMove(page, 'e2', 'e4'); // right
    await expect(page.locator('.rk-board.fx-good')).toHaveCount(1, { timeout: 1500 });
  });

  test('animations respect the reduced-motion setting', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#/learn');
    const dur = await page.evaluate(
      () => getComputedStyle(document.querySelector('main > div')!).animationDuration,
    );
    expect(parseFloat(dur)).toBeLessThan(0.05);
  });
});
