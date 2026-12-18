export interface ExplorerQuery {
  fen: string;
  /** Rating buckets sent to the API (it snaps any value to 0, 1000, 1200, 1400, 1600, 1800, 2000, 2200 or 2500). */
  ratings: readonly number[];
  speeds: readonly string[];
}

export interface OpeningName {
  eco: string;
  name: string;
}

export interface ExplorerMove {
  san: string;
  uci: string;
  games: number;
  white: number;
  draws: number;
  black: number;
  /** games / the games of all listed moves (0..1). Never an estimate: it is computed from the API's counts. */
  share: number;
  averageRating: number | null;
  /** Named opening the move leads to, when it has one. */
  opening: OpeningName | null;
}

export interface ExplorerData {
  /** Games that reached this position (white + draws + black), as reported by the API. */
  total: number;
  /** Games in which one of the listed moves was played. */
  movesTotal: number;
  moves: ExplorerMove[];
  /** The opening name of the position itself. */
  opening: OpeningName | null;
}

/** What a lookup can end in. Anything other than 'ok' means: show a message, never a made-up number. */
export type ExplorerOutcome =
  | { status: 'ok'; data: ExplorerData; fromCache: boolean; fetchedAt: number }
  | { status: 'no-token' }
  | { status: 'unauthorized' }
  | { status: 'rate-limited'; retryAt: number }
  | { status: 'offline'; message: string }
  | { status: 'error'; message: string; httpStatus?: number }
  | { status: 'cancelled' };
