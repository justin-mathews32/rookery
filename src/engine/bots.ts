import type { PvLine } from './types';

/**
 * Bot levels. The labels are approximate: they are tuned so that stronger levels reliably beat
 * weaker ones (see scripts/bot-ladder.ts), not calibrated against any rating pool.
 *
 * Stockfish's own `UCI_Elo` cannot go below 1320, and in testing (scripts/bot-ladder.ts) it did not
 * separate levels reliably under short time limits (its weakening stops at a shallow pick-depth).
 * So every level is built the same way:
 *   - a search-depth cap (deeper = stronger),
 *   - MultiPV candidates, and
 *   - sampling among those candidates: usually a good move, sometimes a natural inferior one.
 */
export interface BotLevel {
  id: string;
  name: string;
  /** Approximate strength; shown as "≈ 800". */
  approxElo: number;
  /** Use Stockfish's UCI_LimitStrength (≥ 1320 only). */
  uciElo?: number;
  depth: number;
  movetimeMs: number;
  multiPv: number;
  /** Softmax temperature in centipawns: higher = more likely to pick a worse candidate. */
  temperature: number;
  /** Chance of deliberately choosing a natural inferior move instead of the best one. */
  blunderRate: number;
  /** Never pick a candidate that is more than this many centipawns worse than the best. */
  maxCpLoss: number;
}

export const BOT_LEVELS: readonly BotLevel[] = [
  { id: 'bot-400', name: 'Rookie', approxElo: 400, depth: 1, movetimeMs: 30, multiPv: 6, temperature: 300, blunderRate: 0.5, maxCpLoss: 900 },
  { id: 'bot-600', name: 'Beginner', approxElo: 600, depth: 1, movetimeMs: 30, multiPv: 6, temperature: 170, blunderRate: 0.3, maxCpLoss: 600 },
  { id: 'bot-800', name: 'Novice', approxElo: 800, depth: 2, movetimeMs: 40, multiPv: 5, temperature: 110, blunderRate: 0.2, maxCpLoss: 450 },
  { id: 'bot-1000', name: 'Club newcomer', approxElo: 1000, depth: 3, movetimeMs: 60, multiPv: 5, temperature: 70, blunderRate: 0.12, maxCpLoss: 320 },
  { id: 'bot-1200', name: 'Club player', approxElo: 1200, depth: 4, movetimeMs: 80, multiPv: 4, temperature: 45, blunderRate: 0.07, maxCpLoss: 220 },
  { id: 'bot-1500', name: 'Intermediate', approxElo: 1500, depth: 6, movetimeMs: 120, multiPv: 3, temperature: 28, blunderRate: 0.035, maxCpLoss: 150 },
  { id: 'bot-1800', name: 'Advanced', approxElo: 1800, depth: 9, movetimeMs: 200, multiPv: 2, temperature: 14, blunderRate: 0.012, maxCpLoss: 80 },
  { id: 'bot-2200', name: 'Expert', approxElo: 2200, depth: 13, movetimeMs: 350, multiPv: 1, temperature: 0, blunderRate: 0, maxCpLoss: 0 },
  { id: 'bot-max', name: 'Maximum', approxElo: 3000, depth: 20, movetimeMs: 700, multiPv: 1, temperature: 0, blunderRate: 0, maxCpLoss: 0 },
];

export const getBotLevel = (id: string): BotLevel => BOT_LEVELS.find((l) => l.id === id) ?? BOT_LEVELS[2]!;

export interface Candidate {
  uci: string;
  /** Centipawns from the point of view of the side to move. */
  cp: number;
}

const MATE_CP = 10_000;

/** Convert engine lines (White-POV scores) into candidates for the side to move. */
export function toCandidates(lines: readonly PvLine[], turn: 'w' | 'b'): Candidate[] {
  const sign = turn === 'w' ? 1 : -1;
  const out: Candidate[] = [];
  for (const l of lines) {
    const uci = l.pv[0];
    if (!uci) continue;
    const cp =
      l.score.kind === 'mate'
        ? (l.score.value * sign > 0 ? 1 : -1) * (MATE_CP - Math.min(Math.abs(l.score.value), 100) * 10)
        : l.score.value * sign;
    out.push({ uci, cp });
  }
  return out.sort((a, b) => b.cp - a.cp);
}

/**
 * Choose a move from sorted candidates. Deterministic for a given rng.
 *  - A forced mate for the bot is always played.
 *  - With probability `blunderRate` the bot plays a natural inferior move (within maxCpLoss).
 *  - Otherwise it samples with weights exp(-loss / temperature), so good moves dominate.
 */
export function selectBotMove(candidates: readonly Candidate[], level: BotLevel, rng: () => number): string | null {
  const sorted = [...candidates].sort((a, b) => b.cp - a.cp);
  const best = sorted[0];
  if (!best) return null;
  if (level.multiPv <= 1 || sorted.length === 1) return best.uci;
  if (best.cp >= MATE_CP - 1000) return best.uci;

  const pool = sorted.filter((c) => best.cp - c.cp <= level.maxCpLoss);
  if (pool.length === 1) return best.uci;

  if (rng() < level.blunderRate) {
    const worse = pool.slice(1);
    return worse[Math.floor(rng() * worse.length)]!.uci;
  }
  const temp = Math.max(1, level.temperature);
  const weights = pool.map((c) => Math.exp(-(best.cp - c.cp) / temp));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i]!;
    if (r <= 0) return pool[i]!.uci;
  }
  return pool[pool.length - 1]!.uci;
}

/** How long the bot may think, given the clock (ms left). Keeps blitz games moving. */
export function thinkTimeMs(level: BotLevel, clockMs: number | null): number {
  if (clockMs === null) return level.movetimeMs;
  return Math.max(30, Math.min(level.movetimeMs, Math.floor(clockMs / 40)));
}

/**
 * Should the bot accept a draw offer? It accepts when it is not better, with more willingness
 * later in the game; weaker bots are less careful and accept more often.
 */
export function botAcceptsDraw(botCp: number, ply: number, level: BotLevel): boolean {
  if (botCp > 60) return false;
  if (botCp <= -60) return true;
  return ply >= 60 || level.approxElo <= 800;
}
