import { Chess } from 'chess.js';
import type { FrequencyData } from '@/data/types';
import type { ExplorerData, OpeningName } from '@/lib/explorer/types';

export interface ReplyMove {
  san: string;
  uci: string;
  games: number;
  /** Share of the games in which one of the listed moves was played (0..1). */
  share: number;
  /** Results after this move, when the source gives them. */
  results: { white: number; draws: number; black: number } | null;
  averageRating: number | null;
  opening: OpeningName | null;
}

export interface RepliesView {
  /** 'lichess': a live or saved explorer answer. 'bundled': the popularity data that ships with the site. */
  source: 'lichess' | 'bundled';
  /** Games that reached the position. */
  total: number;
  /** Games in which one of the listed moves was played: the base that `share` is computed from. */
  movesTotal: number;
  moves: ReplyMove[];
  opening: OpeningName | null;
  fetchedAt: number | null;
  fromCache: boolean;
}

function isLegal(fen: string, uci: string): boolean {
  try {
    new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return true;
  } catch {
    return false;
  }
}

/** `fen` is the position the answer is for: moves that are not legal there are dropped, never shown. */
export function viewFromExplorer(
  d: ExplorerData,
  fromCache: boolean,
  fetchedAt: number,
  fen: string,
): RepliesView {
  return {
    source: 'lichess',
    total: d.total,
    movesTotal: d.movesTotal,
    opening: d.opening,
    fetchedAt,
    fromCache,
    moves: d.moves
      .filter((m) => isLegal(fen, m.uci))
      .map((m) => ({
        san: m.san,
        uci: m.uci,
        games: m.games,
        share: m.share,
        results: { white: m.white, draws: m.draws, black: m.black },
        averageRating: m.averageRating,
        opening: m.opening,
      })),
  };
}

const MIN_BUNDLED_GAMES = 50;

/**
 * The popularity data that ships with the site, for a position it covers (positions in the book, one fixed rating
 * range). Returns null when the position is not in it. Never guesses.
 */
export function viewFromBundled(fen: string, data: FrequencyData | null): RepliesView | null {
  const pos = data?.positions[fen.split(' ').slice(0, 4).join(' ')];
  if (!pos || pos.total < MIN_BUNDLED_GAMES) return null;
  const moves: ReplyMove[] = [];
  for (const m of pos.moves) {
    try {
      const mv = new Chess(fen).move(m.san);
      moves.push({
        san: mv.san,
        uci: mv.from + mv.to + (mv.promotion ?? ''),
        games: m.games,
        share: m.share,
        results: null,
        averageRating: null,
        opening: null,
      });
    } catch {
      /* a move that is not legal here is not shown */
    }
  }
  return moves.length
    ? {
        source: 'bundled',
        total: pos.total,
        movesTotal: pos.total,
        moves,
        opening: null,
        fetchedAt: null,
        fromCache: false,
      }
    : null;
}

/** Picks an index with probability proportional to `games`. `rng` returns [0, 1). */
export function pickWeighted(moves: readonly { games: number }[], rng: () => number): number {
  const total = moves.reduce((n, m) => n + m.games, 0);
  if (moves.length === 0 || total <= 0) return -1;
  let r = rng() * total;
  for (let i = 0; i < moves.length; i++) {
    r -= moves[i]!.games;
    if (r < 0) return i;
  }
  return moves.length - 1;
}
