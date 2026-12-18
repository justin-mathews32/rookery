import type { CatalogEntry } from '@/data/types';

export interface TheoryStatus {
  /**
   * 'named': this exact position has an opening name in the catalog.
   * 'beyond': it does not; `lastNamed` is the latest named opening on the way here, if there was one.
   * 'start': nothing played yet.
   */
  kind: 'start' | 'named' | 'beyond';
  name: string | null;
  eco: string | null;
  /** For 'beyond': the last named opening passed on the way, and how many half-moves ago. */
  lastNamed: { name: string; eco: string; pliesAgo: number } | null;
}

/**
 * Where the position stands in opening theory according to the named-openings catalog. This is the first signal
 * only: the explorer's game counts and the engine refine it in later steps. `exact` is the entry for this very
 * position; `lastNamed` is the longest named line that is a prefix of the moves played.
 */
export function theoryStatus(
  exact: CatalogEntry | null,
  lastNamed: CatalogEntry | null,
  plies: number,
): TheoryStatus {
  if (plies === 0) return { kind: 'start', name: null, eco: null, lastNamed: null };
  if (exact) return { kind: 'named', name: exact.name, eco: exact.eco, lastNamed: null };
  return {
    kind: 'beyond',
    name: null,
    eco: null,
    lastNamed: lastNamed
      ? { name: lastNamed.name, eco: lastNamed.eco, pliesAgo: Math.max(0, plies - lastNamed.ply) }
      : null,
  };
}
