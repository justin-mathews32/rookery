import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Chess } from 'chess.js';
import { expect, type Page } from '@playwright/test';
import type { Opening, Trap, TreeNode } from '../../src/data/types';
import { clickMove } from './helpers';

const rep = JSON.parse(readFileSync(join(process.cwd(), 'src/data/repertoire.json'), 'utf8')) as { openings: Opening[]; traps: Trap[] };

export const getOpening = (id: string): Opening => rep.openings.find((o) => o.id === id)!;
export const getTrap = (id: string): Trap => rep.traps.find((t) => t.id === id)!;

export function nodeAt(o: Opening, path: string[]): TreeNode | null {
  let n: TreeNode = o.tree;
  for (const san of path) {
    const c = n.children.find((x) => x.san === san);
    if (!c) return null;
    n = c;
  }
  return n;
}

/** SAN moves currently on the drill board, read from the move list. */
export async function boardPath(page: Page): Promise<string[]> {
  const list = page.getByTestId('move-list');
  if ((await list.count()) === 0) return [];
  return (await list.getByRole('button').allInnerTexts()).map((t) => t.trim());
}

export function squaresFor(path: string[], san: string): { from: string; to: string } {
  const c = new Chess();
  for (const m of path) c.move(m);
  const mv = c.move(san);
  return { from: mv.from, to: mv.to };
}

export async function playSan(page: Page, path: string[], san: string, orientation: 'white' | 'black') {
  const { from, to } = squaresFor(path, san);
  await clickMove(page, from, to, orientation);
}

/** Play correct book moves until the item result appears. */
export async function playLinePerfectly(page: Page, o: Opening) {
  const orientation = o.side;
  const result = page.getByTestId('item-result');
  for (let guard = 0; guard < 60; guard++) {
    if (await result.isVisible()) return;
    const status = (await page.getByTestId('drill-status').innerText().catch(() => '')) ?? '';
    if (/Your move/.test(status)) {
      const path = await boardPath(page);
      const node = nodeAt(o, path);
      const next = node?.children.find((c) => !c.avoid);
      if (!node || !next) throw new Error(`off book at ${path.join(' ')}`);
      const before = path.length;
      await playSan(page, path, next.san, orientation);
      await expect.poll(async () => (await boardPath(page)).length, { timeout: 4000 }).toBeGreaterThan(before);
    } else {
      await page.waitForTimeout(150);
    }
  }
  throw new Error('line did not finish');
}

export async function learnMainLine(page: Page, openingId: string) {
  await page.goto(`/#/learn/${openingId}`);
  await expect(page.getByTestId('lesson-intro')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('summary-card')).toBeVisible();
  await expect(page.getByTestId('lesson-progress')).toContainText('1 of');
}
