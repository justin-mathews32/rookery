import { expect, test } from '@playwright/test';
import { shotPath } from './helpers';

test.describe('learn mode', () => {
  test('lesson picker lists grouped openings and searches', async ({ page }) => {
    await page.goto('/#/learn');
    await expect(page.getByRole('heading', { name: 'As White' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'As Black' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Defending against tricks' })).toBeVisible();
    await page.getByLabel('Search lessons').fill('caro');
    await expect(page.getByTestId('opening-card')).toHaveCount(1);
    await page.getByTestId('opening-card').click();
    await expect(page).toHaveURL(/#\/learn\/caro-kann/);
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
  });

  test('steps through a line, shows options, branches, breadcrumb and fork markers', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/learn/italian-giuoco-piano');
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
    await page.screenshot({ path: shotPath(4, 'lesson-intro-desktop') });

    await page.keyboard.press('ArrowRight'); // 1.e4
    await expect(page.getByTestId('move-explanation')).toContainText('take the centre');
    await expect(page.getByTestId('their-options')).toBeVisible();
    // Black's main reply first, then the less common ones from the Explorer data (1...d5).
    await expect(page.getByTestId('their-options').getByRole('button').first()).toContainText('…e5');
    await page.keyboard.press('ArrowRight'); // 1...e5
    await expect(page.getByTestId('plan')).toContainText('Develop a knight');
    // It is now the learner's move: the recommended move is offered.
    await expect(page.getByTestId('your-move')).toContainText('Nf3');
    await page.keyboard.press('ArrowRight'); // 2.Nf3
    // opponent options at 2...: Nc6 first, then d6 and Nf6
    const opts = page.getByTestId('their-options').getByRole('button');
    await expect(opts).toHaveCount(3);
    await expect(opts.first()).toContainText('…Nc6');
    await opts.first().click();
    await page.keyboard.press('ArrowRight'); // 3.Bc4
    await expect(page.getByTestId('their-options').getByRole('button')).toHaveCount(4); // Bc5, Nf6, Be7, h6
    await page.getByTestId('their-options').getByRole('button', { name: /…Nf6/ }).click();
    await expect(page.getByTestId('move-explanation')).toContainText('Black attacks e4');
    // fork markers in the breadcrumb, and jumping back to a branching point
    await expect(page.getByTestId('breadcrumb').getByLabel(/Branching point/).first()).toBeVisible();
    await page.screenshot({ path: shotPath(4, 'lesson-branch-desktop') });
    await page.getByTestId('breadcrumb').getByRole('button', { name: /Bc4/ }).click();
    await expect(page.getByTestId('their-options').getByRole('button')).toHaveCount(4);
    await page.getByTestId('breadcrumb').getByRole('button', { name: 'Start' }).click();
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
  });

  test('shows a trap alert and steps through the trap', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/learn/italian-giuoco-piano');
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight'); // 1.e4 e5 2.Nf3
    await page.getByTestId('their-options').getByRole('button', { name: /…d6/ }).click();
    await page.getByTestId('your-move').getByRole('button', { name: /Bc4/ }).click();
    await page.getByTestId('their-options').getByRole('button', { name: /…Bg4/ }).click();
    await page.getByTestId('your-move').getByRole('button', { name: /Nc3/ }).click();
    await page.getByTestId('their-options').getByRole('button', { name: /…g6/ }).click();
    await expect(page.getByTestId('trap-alert')).toContainText("Legal's Mate");
    await page.screenshot({ path: shotPath(4, 'trap-alert-desktop') });
    await page.getByRole('button', { name: 'Show the trap' }).click();
    const dialog = page.getByRole('dialog', { name: "Legal's Mate" });
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId('trap-note')).toContainText('setup');
    for (let i = 0; i < 9; i++) await dialog.getByRole('button', { name: /Next/ }).click();
    await expect(page.getByTestId('trap-note')).toContainText('bait');
    for (let i = 0; i < 4; i++) await dialog.getByRole('button', { name: /Next/ }).click();
    await expect(page.getByTestId('trap-note')).toContainText('Black pins your knight');
    await page.screenshot({ path: shotPath(4, 'trap-player-desktop') });
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });

  test('line end shows the summary card, and progress is remembered', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/learn/scotch-game');
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
    await page.keyboard.press('ArrowDown'); // jump to the end of the main line
    await expect(page.getByTestId('summary-card')).toBeVisible();
    await expect(page.getByTestId('summary-card')).toContainText('Key ideas');
    await expect(page.getByTestId('summary-card')).toContainText('Most common mistake');
    await expect(page.getByTestId('summary-card')).toContainText('Search GothamChess on YouTube');
    await expect(page.getByTestId('lesson-progress')).toContainText('1 of');
    await page.screenshot({ path: shotPath(4, 'summary-card-desktop') });
    await page.getByRole('button', { name: /Next line/ }).click();
    await expect(page.getByTestId('summary-card')).toHaveCount(0);
    await expect(page.getByTestId('breadcrumb')).toBeVisible();
    await page.reload();
    await expect(page.getByTestId('lesson-progress')).toContainText('1 of');
    await page.goto('/#/learn');
    await expect(page.getByText(/1 of \d+ lines seen/).first()).toBeVisible();
  });

  test('engine eval can be hidden to test yourself', async ({ page }) => {
    await page.goto('/#/learn/london-system');
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('eval-bar')).toBeVisible();
    await expect(page.getByTestId('line-score')).toHaveCount(1, { timeout: 20_000 });
    await page.getByRole('switch', { name: 'Show engine in lesson' }).click();
    await expect(page.getByTestId('eval-bar')).toHaveCount(0);
    await expect(page.getByTestId('engine-lines')).toHaveCount(0);
  });

  test('unknown lesson shows a message; mobile layout works', async ({ page }) => {
    await page.goto('/#/learn/nope');
    await expect(page.getByText('Lesson not found')).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/learn/caro-kann');
    await expect(page.getByTestId('lesson-intro')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('move-explanation')).toBeVisible();
    await page.screenshot({ path: shotPath(4, 'lesson-mobile'), fullPage: true });
  });
});
