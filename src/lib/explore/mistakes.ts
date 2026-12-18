import { T } from '@/lib/review/classify';
import { scoreToWinPercent, type Score } from '@/lib/review/winProbability';

export type MistakeLevel = 'inaccuracy' | 'mistake' | 'blunder';

export interface ReplyQuality {
  uci: string;
  san: string;
  share: number;
  /** Win-probability points the replying side loses compared with its best move. */
  drop: number;
  level: MistakeLevel | null;
  /** The best answer for the other side, when the engine found one. */
  punishUci: string | null;
  punishSan: string | null;
  punishScore: Score | null;
}

/** Only replies at least this common are worth an engine search. */
export const MIN_SHARE_TO_JUDGE = 0.05;
export const MAX_REPLIES_JUDGED = 5;

/** Same thresholds as game review, so "mistake" means the same thing everywhere. */
export function mistakeLevel(drop: number): MistakeLevel | null {
  if (drop >= T.mistake) return 'blunder';
  if (drop >= T.inaccuracy) return 'mistake';
  if (drop >= T.good) return 'inaccuracy';
  return null;
}

/** Mover's win chance (0..100) from a White-POV score. */
export function winForMover(score: Score, mover: 'white' | 'black'): number {
  const w = scoreToWinPercent(score);
  return mover === 'white' ? w : 100 - w;
}

/** Which popular replies are worth judging: common enough, most common first. */
export function repliesToJudge<T extends { share: number }>(moves: readonly T[]): T[] {
  return moves.filter((m) => m.share >= MIN_SHARE_TO_JUDGE).slice(0, MAX_REPLIES_JUDGED);
}

/** The most common reply that is a real mistake (a drop of 10+ points), if there is one. */
export function topPunishable(qualities: readonly ReplyQuality[]): ReplyQuality | null {
  return (
    [...qualities]
      .filter((q) => q.level === 'mistake' || q.level === 'blunder')
      .sort((a, b) => b.share - a.share)[0] ?? null
  );
}

export const LEVEL_LABEL: Record<MistakeLevel, string> = {
  inaccuracy: 'Inaccuracy',
  mistake: 'Mistake',
  blunder: 'Blunder',
};
