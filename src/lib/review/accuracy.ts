import { winPercent } from './winProbability';

/**
 * Accuracy maths from Lichess (open source). chess.com's own accuracy formula is proprietary, so
 * numbers here will not match chess.com's; they are comparable only to Lichess-style accuracy.
 */

/** Accuracy (0..100) of one move given the mover's win chance before and after it. */
export function moveAccuracy(winBefore: number, winAfter: number): number {
  const diff = Math.max(0, winBefore - winAfter);
  const raw = 103.1668 * Math.exp(-0.04354 * diff) - 3.1669 + 1; // +1 uncertainty bonus
  return Math.max(0, Math.min(100, raw));
}

function stdDev(values: readonly number[]): number {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length);
}

/**
 * Game accuracy for one player.
 * @param whiteWin  White's win chance (0..100) at every position, index 0 = the start.
 * @param player    Whose accuracy to compute.
 * Mean of (a) the volatility-weighted mean of move accuracies (quiet positions count less) and
 * (b) the harmonic mean (punishes single bad moves).
 */
export function gameAccuracy(whiteWin: readonly number[], player: 'white' | 'black'): number | null {
  const n = whiteWin.length - 1; // number of moves
  if (n < 1) return null;
  const windowSize = Math.max(2, Math.min(8, Math.floor(n / 10)));
  const windows: number[][] = [];
  for (let i = 0; i < Math.min(windowSize, whiteWin.length) - 2; i++) windows.push(whiteWin.slice(0, windowSize));
  for (let i = 0; i + windowSize <= whiteWin.length; i++) windows.push(whiteWin.slice(i, i + windowSize));

  const accs: number[] = [];
  const weights: number[] = [];
  for (let i = 0; i < n; i++) {
    const mover = i % 2 === 0 ? 'white' : 'black';
    if (mover !== player) continue;
    const before = player === 'white' ? whiteWin[i]! : 100 - whiteWin[i]!;
    const after = player === 'white' ? whiteWin[i + 1]! : 100 - whiteWin[i + 1]!;
    accs.push(moveAccuracy(before, after));
    const w = windows[Math.min(i, windows.length - 1)] ?? whiteWin;
    weights.push(Math.max(0.5, Math.min(12, stdDev(w))));
  }
  if (accs.length === 0) return null;
  const weighted = accs.reduce((a, v, i) => a + v * weights[i]!, 0) / weights.reduce((a, b) => a + b, 0);
  const harmonic = accs.length / accs.reduce((a, v) => a + 1 / Math.max(v, 0.001), 0);
  return (weighted + harmonic) / 2;
}

export { winPercent };
