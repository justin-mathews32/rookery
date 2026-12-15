import { expect, test, type Page } from '@playwright/test';
import { shotPath } from './helpers';

// Fixture data exists only inside these tests (injected by intercepting the JSON modules).
// The id is obviously fake and is never part of the shipped app.
const THUMB = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#3a3835"/><text x="160" y="95" text-anchor="middle" fill="#fff" font-size="20">TEST FIXTURE</text></svg>')}`;
const FIX_VIDEOS = {
  generatedAt: '2000-01-01T00:00:00Z',
  channel: { id: 'FIXTURE', title: 'Fixture channel', uploadsPlaylist: 'FIXTURE' },
  videos: [{ id: 'FIXTURE0001', title: 'Caro-Kann Defense — FIXTURE (test data)', publishedAt: '2024-02-03T00:00:00Z', thumbnail: THUMB }],
};
const FIX_MATCHES = { 'caro-kann': ['FIXTURE0001'] };

async function fixtureVideos(page: Page) {
  const mod = (body: unknown) => ({ contentType: 'text/javascript', body: `export default ${JSON.stringify(body)};` });
  await page.route('**/src/data/gotham-videos.json*', (r) => r.fulfill(mod(FIX_VIDEOS)));
  await page.route('**/src/data/video-matches.json*', (r) => r.fulfill(mod(FIX_MATCHES)));
  await page.route('**youtube-nocookie.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<html><body>player fixture</body></html>' }));
}

test.describe('videos', () => {
  test('with no fetched videos, every opening shows the search link and never an embed', async ({ page }) => {
    await page.goto('/#/openings/caro-kann');
    await page.getByRole('tab', { name: 'Videos' }).click();
    await expect(page.getByTestId('video-list')).toContainText('No verified GothamChess video');
    await expect(page.getByTestId('video-search-link')).toHaveAttribute('href', 'https://www.youtube.com/results?search_query=gothamchess+Caro-Kann+Defense');
    await expect(page.getByTestId('video-card')).toHaveCount(0);
    await expect(page.locator('iframe')).toHaveCount(0);
    // the library's "Has video" filter has nothing to show
    await page.goto('/#/openings');
    await page.getByLabel('Has video').check();
    await expect(page.getByText('No openings match')).toBeVisible();
  });

  test('a matched video shows a thumbnail card, loads the nocookie player on click, and links to YouTube', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await fixtureVideos(page);
    await page.goto('/#/openings/caro-kann');
    await page.getByRole('tab', { name: 'Videos' }).click();
    const card = page.getByTestId('video-card');
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('Caro-Kann Defense — FIXTURE');
    await expect(card.locator('iframe')).toHaveCount(0); // nothing loads from YouTube until clicked
    await expect(card.getByRole('link', { name: /Open on YouTube/ })).toHaveAttribute('href', 'https://www.youtube.com/watch?v=FIXTURE0001');
    await page.screenshot({ path: shotPath(8, 'videos-tab-desktop') });
    await card.getByRole('button', { name: /Play video/ }).click();
    await expect(card.locator('iframe')).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/FIXTURE0001\?/);
    // an opening with no match still offers the search link
    await page.goto('/#/openings/scotch-game');
    await page.getByRole('tab', { name: 'Videos' }).click();
    await expect(page.getByTestId('video-card')).toHaveCount(0);
    await expect(page.getByTestId('video-search-link')).toHaveAttribute('href', /gothamchess\+Scotch\+Game/);
  });

  test('videos appear in Learn, at the start and at the end of a line', async ({ page }) => {
    await fixtureVideos(page);
    await page.goto('/#/learn/caro-kann');
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
    await expect(page.getByTestId('lesson-intro').getByTestId('video-card')).toHaveCount(1);
    await page.keyboard.press('ArrowDown');
    await expect(page.getByTestId('summary-card').getByTestId('video-card')).toHaveCount(1);
  });

  test('the library filter and card badge use the matches', async ({ page }) => {
    await fixtureVideos(page);
    await page.goto('/#/openings');
    await expect(page.getByTestId('opening-card').first()).toBeVisible();
    await page.getByLabel('Has video').check();
    await expect(page.getByTestId('opening-card')).toHaveCount(1);
    await expect(page.getByTestId('opening-card')).toContainText('Caro-Kann');
    await expect(page.getByTestId('opening-card')).toContainText('video');
  });

  test('mobile layout for the videos tab', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await fixtureVideos(page);
    await page.goto('/#/openings/caro-kann');
    await page.getByRole('tab', { name: 'Videos' }).click();
    await expect(page.getByTestId('video-card')).toBeVisible();
    await page.screenshot({ path: shotPath(8, 'videos-mobile'), fullPage: true });
  });
});
