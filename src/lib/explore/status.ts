/** Fewer games than this and the percentages are too thin to lean on. */
export const MIN_THEORY_GAMES = 50;

export type DatabaseState =
  | { state: 'ok'; total: number; source: 'lichess' | 'bundled' }
  | { state: 'unavailable' }
  | { state: 'loading' };

export type TheoryKind =
  /** Plenty of real games reach this position (and/or it has an opening name). */
  | 'theory'
  /** The database has games, but too few to trust the percentages. */
  | 'thin'
  /** No game in the database reached this position. */
  | 'out'
  /** The database could not be reached, so we cannot say. */
  | 'unknown'
  | 'loading';

export interface PositionStatus {
  kind: TheoryKind;
  /** True when the engine, not game statistics, should lead. */
  engineOnly: boolean;
  title: string;
  detail: string;
}

/**
 * Where the position stands: known theory, or beyond the game database (so engine-only). `named` says the
 * opening catalog has a name for this exact position; `db` is what the explorer (or the bundled data) said.
 */
export function positionStatus(named: boolean, db: DatabaseState): PositionStatus {
  if (db.state === 'loading')
    return { kind: 'loading', engineOnly: false, title: 'Checking the game database…', detail: '' };
  if (db.state === 'unavailable') {
    return named
      ? {
          kind: 'theory',
          engineOnly: false,
          title: 'Named opening',
          detail:
            'The opening catalog knows this position. The game database is not available right now, so there are no percentages.',
        }
      : {
          kind: 'unknown',
          engineOnly: false,
          title: 'Cannot tell if this is still theory',
          detail: 'The game database is not available right now. Stockfish’s analysis below still works.',
        };
  }
  if (db.total >= MIN_THEORY_GAMES) {
    return {
      kind: 'theory',
      engineOnly: false,
      title: 'In known theory',
      detail: `${db.total.toLocaleString()} real games reached this position${named ? ' and it has an opening name' : ''}.`,
    };
  }
  if (db.total > 0) {
    return {
      kind: 'thin',
      engineOnly: true,
      title: 'Left known theory',
      detail: `Only ${db.total.toLocaleString()} game${db.total === 1 ? '' : 's'} reached this position, too few for reliable percentages. From here Stockfish leads.`,
    };
  }
  return {
    kind: 'out',
    engineOnly: true,
    title: 'Left known theory',
    detail: 'No game in the database reached this position. From here it is engine-only analysis.',
  };
}
