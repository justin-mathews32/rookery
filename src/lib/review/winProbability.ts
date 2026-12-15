/**
 * Win-probability model from Lichess (open source, derived from real game outcomes).
 * chess.com's own "expected points" formula is proprietary, so results will not match it exactly.
 */
export const WIN_PROB_K = 0.00368208;

/** Convert a centipawn score (from one side's point of view) to that side's win chance, 0..100. */
export function winPercent(cp: number): number {
  const clamped = Math.max(-1000, Math.min(1000, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-WIN_PROB_K * clamped)) - 1);
}

export interface Score {
  kind: 'cp' | 'mate';
  value: number;
}

/** Win chance (0..100) for the side the score is expressed for. Mate scores are 100 / 0. */
export function scoreToWinPercent(score: Score): number {
  if (score.kind === 'mate') {
    if (score.value === 0) return 0;
    return score.value > 0 ? 100 : 0;
  }
  return winPercent(score.value);
}
