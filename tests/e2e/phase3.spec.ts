import { expect, test } from '@playwright/test';
import { clickMove, shotPath } from './helpers';

test.describe('library, opening page and explorer', () => {
  test('library lists all openings and filters work', async ({ page }) => {
    await page.goto('/#/openings');
    await expect(page.getByTestId('opening-card').first()).toBeVisible();
    const total = await page.getByTestId('opening-card').count();
    expect(total).toBeGreaterThanOrEqual(35);
    await expect(page.getByTestId('result-count')).toContainText(`${total} of ${total}`);

    await page.getByLabel('Search openings').fill('caro');
    await expect(page.getByTestId('opening-card')).toHaveCount(1);
    await expect(page.getByTestId('opening-card')).toContainText('Caro-Kann');

    await page.getByLabel('Search openings').fill('C50');
    await expect(page.getByTestId('opening-card').first()).toBeVisible();

    await page.getByLabel('Search openings').fill('');
    await page.getByRole('radio', { name: 'Black', exact: true }).click();
    const black = await page.getByTestId('opening-card').count();
    expect(black).toBeLessThan(total);
    expect(black).toBeGreaterThan(10);
    await page.getByRole('radio', { name: '1.d4' }).click();
    const blackD4 = await page.getByTestId('opening-card').count();
    expect(blackD4).toBeLessThan(black);
    await page.getByRole('radio', { name: 'Black', exact: true }).click(); // still black
    await page.getByRole('button', { name: 'trappy' }).click();
    await expect(page.getByTestId('opening-card').first()).toBeVisible();

    await page.getByLabel('Search openings').fill('zzzzqq');
    await expect(page.getByText('No openings match')).toBeVisible();
    await page.screenshot({ path: shotPath(3, 'library-empty-desktop') });
  });

  test('library screenshot', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/openings');
    await expect(page.getByTestId('opening-card').first()).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: shotPath(3, 'library-desktop') });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    await page.screenshot({ path: shotPath(3, 'library-mobile') });
  });

  test('opening page: overview, stepping the line, tree jump, traps, search link', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/openings/italian-giuoco-piano');
    await expect(page.getByRole('heading', { name: 'Italian Game: Giuoco Piano' })).toBeVisible();
    await expect(page.getByText('Key ideas')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Learn' })).toBeVisible();
    await expect(page.getByText("Legal's Mate")).toBeVisible();
    await page.screenshot({ path: shotPath(3, 'opening-overview-desktop') });

    await page.getByRole('tab', { name: 'Line' }).click();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('move-note')).toContainText('Develops a piece');
    await page.screenshot({ path: shotPath(3, 'opening-line-desktop') });

    await page.getByRole('tab', { name: 'Tree' }).click();
    await expect(page.getByTestId('tree-view')).toBeVisible();
    await page.getByTestId('tree-view').getByRole('button', { name: /^3\.\.\. Nf6\b/ }).filter({ hasText: '35%' }).click(); // Nf6 also appears in the 2...d6 branch
    await page.getByRole('tab', { name: 'Line' }).click();
    await expect(page.getByTestId('move-note')).toContainText('Black attacks e4 straight away');
    await page.getByRole('tab', { name: 'Videos' }).click();
    const link = page.getByRole('link', { name: /Search GothamChess on YouTube/ });
    await expect(link).toHaveAttribute('href', /youtube\.com\/results\?search_query=gothamchess\+Italian\+Game\+Giuoco\+Piano/);
    await page.getByRole('tab', { name: 'Tree' }).click();
    await page.screenshot({ path: shotPath(3, 'opening-tree-desktop') });
  });

  test('explorer names positions and plays continuations, with transposition', async ({ page }) => {
    await page.goto('/#/openings?tab=explorer');
    await expect(page.getByTestId('explorer-name')).toContainText('Starting position', { timeout: 15_000 });
    await clickMove(page, 'e2', 'e4');
    await expect(page.getByTestId('explorer-name')).toContainText('King\'s Pawn');
    await page.getByTestId('explorer').getByRole('button', { name: /^e5/ }).click();
    await page.getByTestId('explorer').getByRole('button', { name: /^Nf3/ }).click();
    await page.getByTestId('explorer').getByRole('button', { name: /^Nc6/ }).click();
    await page.getByTestId('explorer').getByRole('button', { name: /^Bc4/ }).click();
    await expect(page.getByTestId('explorer-name')).toContainText('Italian Game');
    await page.getByTestId('explorer').getByRole('button', { name: /^Bc5/ }).click();
    await expect(page.getByTestId('explorer-name')).toContainText('Giuoco Piano');
    await page.screenshot({ path: shotPath(3, 'explorer-desktop') });
  });

  test('unknown opening shows a friendly message', async ({ page }) => {
    await page.goto('/#/openings/not-a-real-opening');
    await expect(page.getByText('Opening not found')).toBeVisible();
  });

  test('opening page on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/openings/caro-kann');
    await expect(page.getByRole('heading', { name: 'Caro-Kann Defense' })).toBeVisible();
    await page.screenshot({ path: shotPath(3, 'opening-mobile'), fullPage: true });
  });
});
