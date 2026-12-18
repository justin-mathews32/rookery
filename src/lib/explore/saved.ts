import { Chess, type Square } from 'chess.js';
import type { TreeNode } from '@/data/types';
import type { SrsCard } from '@/lib/srs/scheduler';
import { isDue } from '@/lib/srs/scheduler';
import { scoreText } from './explain';
import type { Recommendation, Suggestion } from './recommend';

export interface SavedAnswer {
  san: string;
  uci: string;
  /** Why this move is accepted, in one sentence (shown when the learner misses it). */
  why: string;
  source: 'engine' | 'alternative' | 'popular';
}

/** A position found in Explore, saved so review mode can ask for the best move there. */
export interface SavedPosition {
  /** Position without move counters: one row per position. */
  epd: string;
  fen: string;
  /** The side to move, i.e. the side the learner plays when reviewing this position. */
  side: 'white' | 'black';
  answers: SavedAnswer[];
  /** Search depth of the engine when it was saved. */
  depth: number;
  openingName: string | null;
  addedAt: number;
}

export const savedCardId = (epd: string): string => `pos:${epd}`;
export const epdOf = (fen: string): string => fen.split(' ').slice(0, 4).join(' ');

/** A move within this many win-probability points of Stockfish's best is accepted too. */
const ACCEPT_WITHIN = 5;

function answerFor(s: Suggestion, source: SavedAnswer['source'], depth: number): SavedAnswer {
  const lead = s.effects[0] ? ` ${s.effects[0]}` : '';
  const score = s.score ? `${scoreText(s.score)} at depth ${depth}` : 'popular with real players';
  const prefix =
    source === 'engine'
      ? 'Stockfish’s top choice'
      : source === 'popular'
        ? 'The most popular move'
        : 'Another strong move';
  return { san: s.san, uci: s.uci, source, why: `${prefix} (${score}).${lead}` };
}

/**
 * What to save for the position: the engine's choice plus every move that is about as good (and the most popular
 * move when it costs little). Returns null when there is no engine suggestion to base it on.
 */
export function buildSaved(
  fen: string,
  rec: Recommendation,
  depth: number,
  openingName: string | null,
  now: number,
): SavedPosition | null {
  if (!rec.engine) return null;
  const answers: SavedAnswer[] = [answerFor(rec.engine, 'engine', depth)];
  const bestWin = rec.engine.win;
  for (const alt of rec.alternatives) {
    if (bestWin !== null && alt.win !== null && bestWin - alt.win <= ACCEPT_WITHIN)
      answers.push(answerFor(alt, 'alternative', depth));
  }
  if (
    rec.popular &&
    !answers.some((a) => a.uci === rec.popular!.uci) &&
    rec.popularCost !== null &&
    rec.popularCost <= ACCEPT_WITHIN
  ) {
    answers.push(answerFor(rec.popular, 'popular', depth));
  }
  return {
    epd: epdOf(fen),
    fen,
    side: fen.split(' ')[1] === 'b' ? 'black' : 'white',
    answers,
    depth,
    openingName,
    addedAt: now,
  };
}

/** A one-move tree for the drill engine: the saved position as the root, each accepted answer as a child. */
export function savedToTree(p: SavedPosition): TreeNode {
  const rootPly = p.side === 'white' ? 0 : 1; // the drill engine derives whose move it is from the ply
  const root: TreeNode = {
    san: '',
    fen: p.fen,
    ply: rootPly,
    comment: '',
    arrows: [],
    isMainLine: true,
    children: [],
  };
  for (const a of p.answers) {
    const chess = new Chess(p.fen);
    try {
      const m = chess.move({
        from: a.uci.slice(0, 2) as Square,
        to: a.uci.slice(2, 4) as Square,
        promotion: a.uci[4],
      });
      root.children.push({
        san: m.san,
        fen: chess.fen(),
        ply: rootPly + 1,
        comment: a.why,
        arrows: [],
        isMainLine: root.children.length === 0,
        children: [],
      });
    } catch {
      /* an answer that is no longer legal is skipped */
    }
  }
  return root;
}

/** Saved positions to review now: never reviewed yet, or scheduled for today or earlier. */
export function dueSaved(
  saved: readonly SavedPosition[],
  cards: readonly SrsCard[],
  now: number,
): SavedPosition[] {
  const byId = new Map(cards.map((c) => [c.id, c]));
  return saved
    .filter((p) => {
      const c = byId.get(savedCardId(p.epd));
      return !c || isDue(c, now);
    })
    .sort((a, b) => a.addedAt - b.addedAt);
}
