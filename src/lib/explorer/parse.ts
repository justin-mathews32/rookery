import type { ExplorerData, ExplorerMove, OpeningName } from './types';

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);

function opening(v: unknown): OpeningName | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as { eco?: unknown; name?: unknown };
  return typeof o.eco === 'string' && typeof o.name === 'string' ? { eco: o.eco, name: o.name } : null;
}

/**
 * Reads a Lichess opening-explorer response. Returns null when the body is not an explorer response at all,
 * so a broken reply is reported as an error instead of being shown as "no games".
 */
export function parseExplorer(json: unknown, maxMoves = 12): ExplorerData | null {
  if (!json || typeof json !== 'object') return null;
  const r = json as { white?: unknown; draws?: unknown; black?: unknown; moves?: unknown; opening?: unknown };
  if (!Array.isArray(r.moves)) return null;

  const raw: Omit<ExplorerMove, 'share'>[] = [];
  for (const m of r.moves as unknown[]) {
    if (!m || typeof m !== 'object') continue;
    const x = m as Record<string, unknown>;
    if (typeof x.san !== 'string' || typeof x.uci !== 'string') continue;
    const white = num(x.white);
    const draws = num(x.draws);
    const black = num(x.black);
    const games = white + draws + black;
    if (games === 0) continue;
    raw.push({
      san: x.san,
      uci: x.uci,
      games,
      white,
      draws,
      black,
      averageRating: typeof x.averageRating === 'number' ? x.averageRating : null,
      opening: opening(x.opening),
    });
  }
  const movesTotal = raw.reduce((n, m) => n + m.games, 0);
  const moves = raw
    .map((m) => ({ ...m, share: movesTotal > 0 ? m.games / movesTotal : 0 }))
    .sort((a, b) => b.games - a.games)
    .slice(0, maxMoves);
  return {
    total: num(r.white) + num(r.draws) + num(r.black),
    movesTotal,
    moves,
    opening: opening(r.opening),
  };
}
