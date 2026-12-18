// Pure geometry for the board's arrow overlay. Coordinates are in "square units": the board is 8 x 8,
// the center of the top-left square (as the viewer sees it) is (0.5, 0.5).
export type Orientation = 'white' | 'black';
export interface Pt {
  x: number;
  y: number;
}

export const SHAFT_WIDTH = 0.19;
export const HEAD_LENGTH = 0.46;
export const HEAD_HALF_WIDTH = 0.3;
/** How far the tip stops short of the target square's center. */
const TIP_PULLBACK = 0.06;

const FILES = 'abcdefgh';

export function squareToXY(square: string, orientation: Orientation): Pt {
  const file = FILES.indexOf(square[0] ?? '');
  const rank = Number(square[1]) - 1;
  return orientation === 'white' ? { x: file + 0.5, y: 7 - rank + 0.5 } : { x: 7 - file + 0.5, y: rank + 0.5 };
}

/** The square under a point of the board element, or null outside the board. */
export function squareFromPoint(px: number, py: number, width: number, height: number, orientation: Orientation): string | null {
  if (width <= 0 || height <= 0 || px < 0 || py < 0 || px >= width || py >= height) return null;
  const col = Math.floor((px / width) * 8);
  const row = Math.floor((py / height) * 8);
  const file = orientation === 'white' ? col : 7 - col;
  const rank = orientation === 'white' ? 7 - row : row;
  return `${FILES[file]}${rank + 1}`;
}

export function isKnightMove(from: string, to: string): boolean {
  const dx = Math.abs(FILES.indexOf(from[0] ?? '') - FILES.indexOf(to[0] ?? ''));
  const dy = Math.abs(Number(from[1]) - Number(to[1]));
  return (dx === 1 && dy === 2) || (dx === 2 && dy === 1);
}

/** Center-line of an arrow. Knight moves bend: two squares along the long side, then one across. */
export function arrowPath(from: string, to: string, orientation: Orientation): Pt[] {
  const a = squareToXY(from, orientation);
  const b = squareToXY(to, orientation);
  if (!isKnightMove(from, to)) return [a, b];
  const longX = Math.abs(b.x - a.x) > Math.abs(b.y - a.y);
  return [a, longX ? { x: b.x, y: a.y } : { x: a.x, y: b.y }, b];
}

export interface ArrowShape {
  /** Points of the shaft polyline (ends where the head begins). */
  shaft: Pt[];
  /** Triangle: tip first. */
  head: [Pt, Pt, Pt];
}

export function arrowShape(path: readonly Pt[]): ArrowShape {
  const end = path[path.length - 1]!;
  const prev = path[path.length - 2]!;
  const dx = end.x - prev.x;
  const dy = end.y - prev.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const tip = { x: end.x - ux * TIP_PULLBACK, y: end.y - uy * TIP_PULLBACK };
  const baseLen = Math.min(HEAD_LENGTH, Math.max(0.1, len - TIP_PULLBACK - 0.05));
  const base = { x: tip.x - ux * baseLen, y: tip.y - uy * baseLen };
  const nx = -uy;
  const ny = ux;
  return {
    shaft: [...path.slice(0, -1), base],
    head: [tip, { x: base.x + nx * HEAD_HALF_WIDTH, y: base.y + ny * HEAD_HALF_WIDTH }, { x: base.x - nx * HEAD_HALF_WIDTH, y: base.y - ny * HEAD_HALF_WIDTH }],
  };
}

export const pts = (p: readonly Pt[]): string => p.map((q) => `${+q.x.toFixed(3)},${+q.y.toFixed(3)}`).join(' ');
