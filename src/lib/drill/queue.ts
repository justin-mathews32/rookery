import type { Opening, Side, TreeNode } from '@/data/types';
import { leafKey } from '@/lib/repertoire/lesson';
import { whoMoved } from '@/lib/repertoire/parse';
import { leafPaths, nodeAtPath, nodesAlongPath, seededRng } from '@/lib/repertoire/tree';
import { dueSaved, type SavedPosition } from '@/lib/explore/saved';
import { MASTERED_INTERVAL_DAYS, isDue, type SrsCard } from '@/lib/srs/scheduler';

export interface DrillLine {
  id: string;
  openingId: string;
  side: Side;
  path: string[];
}

export const lineId = (openingId: string, path: readonly string[]): string => `${openingId}:${leafKey(path)}`;

/** Every line a learner can be asked to know: leaf paths that do not run through an `avoid` move. */
export function allLines(o: Opening): DrillLine[] {
  const out: DrillLine[] = [];
  for (const path of leafPaths(o.tree)) {
    const nodes = nodesAlongPath(o.tree, path) ?? [];
    if (nodes.some((n) => n.avoid)) continue;
    out.push({ id: lineId(o.id, path), openingId: o.id, side: o.side, path });
  }
  return out;
}

export interface DueQueue {
  due: DrillLine[];
  /** Lines the learner has seen in Learn but never drilled. */
  fresh: DrillLine[];
  /** Positions saved from Explore that are due for review. */
  saved: SavedPosition[];
}

const MAX_NEW_PER_SESSION = 8;

/**
 * Lines to drill today: scheduled cards that are due (most overdue first), then lines learned in
 * Learn mode that have no card yet.
 */
export function dueQueue(
  openings: readonly Opening[],
  cards: readonly SrsCard[],
  learned: ReadonlyMap<string, ReadonlySet<string>>,
  now: number,
  saved: readonly SavedPosition[] = [],
): DueQueue {
  const byId = new Map(cards.map((c) => [c.id, c]));
  const due: { line: DrillLine; card: SrsCard }[] = [];
  const fresh: DrillLine[] = [];
  for (const o of openings) {
    for (const line of allLines(o)) {
      const card = byId.get(line.id);
      if (card) {
        if (isDue(card, now)) due.push({ line, card });
      } else if (learned.get(o.id)?.has(leafKey(line.path))) {
        fresh.push(line);
      }
    }
  }
  due.sort((a, b) => a.card.due - b.card.due || a.card.ease - b.card.ease);
  return { due: due.map((d) => d.line), fresh: fresh.slice(0, MAX_NEW_PER_SESSION), saved: dueSaved(saved, cards, now) };
}

export const queueSize = (q: DueQueue): number => q.due.length + q.fresh.length + q.saved.length;

/** Mastery of an opening, 0..1: how far each of its lines has progressed towards a 3-week interval. */
export function masteryByOpening(openings: readonly Opening[], cards: readonly SrsCard[]): Map<string, number> {
  const byId = new Map(cards.map((c) => [c.id, c]));
  const out = new Map<string, number>();
  for (const o of openings) {
    const lines = allLines(o);
    if (lines.length === 0) continue;
    let sum = 0;
    for (const l of lines) {
      const c = byId.get(l.id);
      if (c) sum += Math.min(1, c.interval / MASTERED_INTERVAL_DAYS);
    }
    out.set(o.id, sum / lines.length);
  }
  return out;
}

export interface PositionQuestion {
  opening: Opening;
  /** SAN moves leading to the position (the learner is to move). */
  path: string[];
  node: TreeNode;
}

/** A random position from the repertoire where the learner is to move, at least `minPly` plies deep. */
export function randomPosition(openings: readonly Opening[], rng: () => number, side?: Side, minPly = 3): PositionQuestion | null {
  const pool = openings.filter((o) => !side || o.side === side);
  for (let attempt = 0; attempt < 50 && pool.length; attempt++) {
    const o = pool[Math.floor(rng() * pool.length)]!;
    const lines = allLines(o);
    if (lines.length === 0) continue;
    const line = lines[Math.floor(rng() * lines.length)]!;
    const candidates: number[] = [];
    for (let i = minPly; i < line.path.length; i++) {
      // position after `i` plies, with the learner to move next
      const node = nodeAtPath(o.tree, line.path.slice(0, i));
      if (node && whoMoved(node.ply + 1) === o.side && node.children.some((c) => !c.avoid)) candidates.push(i);
    }
    if (candidates.length === 0) continue;
    const i = candidates[Math.floor(rng() * candidates.length)]!;
    const path = line.path.slice(0, i);
    return { opening: o, path, node: nodeAtPath(o.tree, path)! };
  }
  return null;
}

export { seededRng };
