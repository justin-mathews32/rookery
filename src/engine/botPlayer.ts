import { EngineService, createStockfishWorker } from './EngineService';
import { selectBotMove, thinkTimeMs, toCandidates, type BotLevel } from './bots';

let botEngine: EngineService | null = null;

/** A dedicated engine for the bot, so live analysis and hints never fight it for the search slot. */
export function getBotEngine(): EngineService {
  botEngine ??= new EngineService(createStockfishWorker);
  return botEngine;
}

export function cancelBotSearch(): void {
  botEngine?.cancel();
}

/** Ask the bot for a move (UCI). Returns null if the search was cancelled. */
export async function pickBotMove(fen: string, level: BotLevel, clockMs: number | null, rng: () => number): Promise<string | null> {
  const turn = fen.split(' ')[1] === 'b' ? 'b' : 'w';
  const res = await getBotEngine().search({
    fen,
    multiPv: level.multiPv,
    limit: { depth: level.depth, movetimeMs: thinkTimeMs(level, clockMs) },
    options: level.uciElo ? { limitStrength: true, uciElo: level.uciElo, skillLevel: 20 } : { limitStrength: false, skillLevel: 20 },
  });
  if (res.cancelled) return null;
  return selectBotMove(toCandidates(res.lines, turn), level, rng) ?? res.bestMove;
}
