import type { Locator, Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';

export async function squareCenter(board: Locator, square: string, orientation: 'white' | 'black' = 'white') {
  const box = await board.boundingBox();
  if (!box) throw new Error('board not visible');
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  const col = orientation === 'white' ? file : 7 - file;
  const row = orientation === 'white' ? 7 - rank : rank;
  return { x: box.x + ((col + 0.5) * box.width) / 8, y: box.y + ((row + 0.5) * box.height) / 8 };
}

/** Click-to-move: click the origin, then the destination. */
export async function clickMove(page: Page, from: string, to: string, orientation: 'white' | 'black' = 'white') {
  const board = page.getByTestId('board').first();
  const a = await squareCenter(board, from, orientation);
  await page.mouse.click(a.x, a.y);
  const b = await squareCenter(board, to, orientation);
  await page.mouse.click(b.x, b.y);
  await page.waitForTimeout(260); // let the piece animation finish
}

export async function dragMove(page: Page, from: string, to: string, orientation: 'white' | 'black' = 'white') {
  const board = page.getByTestId('board').first();
  const a = await squareCenter(board, from, orientation);
  const b = await squareCenter(board, to, orientation);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 5 });
  await page.mouse.move(b.x, b.y, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(260);
}

export function shotPath(phase: number, name: string): string {
  mkdirSync(`screenshots/phase-${phase}`, { recursive: true });
  return `screenshots/phase-${phase}/${name}.png`;
}
