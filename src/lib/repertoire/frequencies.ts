import type { FrequencyMove } from '@/data/types';

interface ExplorerMove {
  san?: string;
  white?: number;
  draws?: number;
  black?: number;
}
interface ExplorerResponse {
  white?: number;
  draws?: number;
  black?: number;
  moves?: ExplorerMove[];
}

const games = (m: { white?: number; draws?: number; black?: number }) => (m.white ?? 0) + (m.draws ?? 0) + (m.black ?? 0);

/** Turn a Lichess Opening Explorer response into move shares. `total` counts games with a next move. */
export function parseExplorerResponse(json: unknown): { total: number; moves: FrequencyMove[] } {
  const r = (json ?? {}) as ExplorerResponse;
  const moves = (r.moves ?? []).filter((m): m is ExplorerMove & { san: string } => typeof m.san === 'string');
  const total = moves.reduce((n, m) => n + games(m), 0);
  return {
    total,
    moves: moves
      .map((m) => ({ san: m.san, games: games(m), share: total > 0 ? games(m) / total : 0 }))
      .filter((m) => m.games > 0)
      .sort((a, b) => b.games - a.games),
  };
}
