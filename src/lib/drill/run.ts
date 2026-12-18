import { Chess, type PieceSymbol, type Square } from 'chess.js';
import type { Side, TreeNode } from '@/data/types';
import { whoMoved } from '@/lib/repertoire/parse';
import { acceptableUserMoves, nodeAtPath, pickWeighted } from '@/lib/repertoire/tree';
import { gradeRun, type Grade } from '@/lib/srs/scheduler';

export interface Pending {
  /** The move the learner tried (SAN), or '' when they asked for a hint. */
  wrong: string;
  correct: TreeNode;
  /** Square of the wrong attempt, for the red X. */
  wrongSquare: string | null;
  /** Set when the move was a fine move but not the one this card is about. */
  alsoGood: boolean;
}

export interface DrillRunState {
  root: TreeNode;
  side: Side;
  node: TreeNode;
  path: string[];
  /** The line this run must follow (SAN moves). Opponent replies are forced to it. */
  forced: string[] | null;
  /** Finish after the learner's next correct move (random-position drills). */
  oneMove: boolean;
  mistakes: number;
  /** Positions where the full move was shown (hint level 3). */
  hints: number;
  /** Positions where only a nudge was used (hint level 1 or 2). */
  softHints: number;
  /** How much help has been given for the position now on the board: 0 none, 1 the piece, 2 the square, 3 the move. */
  hintLevel: 0 | 1 | 2 | 3;
  userMoves: number;
  correctFirstTry: number;
  gaveUp: boolean;
  pending: Pending | null;
  status: 'user' | 'opponent' | 'done';
}

export function sanFromMove(fen: string, from: string, to: string, promotion?: string): string | null {
  try {
    return new Chess(fen).move({ from: from as Square, to: to as Square, promotion: promotion as PieceSymbol | undefined }).san;
  } catch {
    return null;
  }
}

function statusFor(node: TreeNode, side: Side): DrillRunState['status'] {
  if (node.children.length === 0) return 'done';
  return whoMoved(node.ply + 1) === side ? 'user' : 'opponent';
}

export function startRun(
  root: TreeNode,
  side: Side,
  opts: { forced?: string[]; from?: string[]; oneMove?: boolean } = {},
): DrillRunState {
  const path = opts.from ?? [];
  const node = nodeAtPath(root, path) ?? root;
  return {
    root, side, node, path: [...path],
    forced: opts.forced ?? null,
    oneMove: opts.oneMove ?? false,
    mistakes: 0, hints: 0, softHints: 0, hintLevel: 0, userMoves: 0, correctFirstTry: 0, gaveUp: false,
    pending: null,
    status: statusFor(node, side),
  };
}

/** The moves that count as right at this point. */
export function expectedMoves(s: DrillRunState): TreeNode[] {
  const ok = acceptableUserMoves(s.node);
  if (s.forced) {
    const want = s.forced[s.path.length];
    const forcedChild = ok.find((c) => c.san === want);
    if (forcedChild) return [forcedChild];
  }
  return ok;
}

/** The single "book" move shown as the answer: the recommended (first) expected move. */
export function bookMove(s: DrillRunState): TreeNode | undefined {
  return expectedMoves(s)[0];
}

const firstSentence = (t: string): string => /^(.*?[.!?])(\s|$)/.exec(t)?.[1] ?? t;

/** One line explaining why the book move is better. */
export function whyBookMove(correct: TreeNode): string {
  return `${correct.san} is the book move. ${firstSentence(correct.comment)}`;
}

export function playUserMove(s: DrillRunState, san: string | null, attemptedSquare: string | null): DrillRunState {
  if (s.status !== 'user') return s;
  const expected = expectedMoves(s);
  const hit = san ? expected.find((c) => c.san === san) : undefined;
  if (hit) {
    const first = s.pending === null;
    const node = hit;
    return {
      ...s,
      node,
      path: [...s.path, node.san],
      userMoves: s.userMoves + (first ? 1 : 0),
      correctFirstTry: s.correctFirstTry + (first ? 1 : 0),
      pending: null,
      hintLevel: 0,
      status: s.oneMove ? 'done' : statusFor(node, s.side),
    };
  }
  // Wrong. Count the mistake once per position, however many wrong tries follow.
  const first = s.pending === null;
  const alsoGood = !!(san && s.forced && acceptableUserMoves(s.node).some((c) => c.san === san));
  const correct = expected[0]!;
  return {
    ...s,
    mistakes: s.mistakes + (first ? 1 : 0),
    userMoves: s.userMoves + (first ? 1 : 0),
    pending: { wrong: san ?? '', correct, wrongSquare: attemptedSquare, alsoGood },
  };
}

export const MAX_HINT_LEVEL = 3;

/**
 * Asks for the next level of help for the current position. Level 1 names the piece to move, level 2 adds the
 * square it goes to, level 3 shows the whole move and why it is played. A position counts once, at the deepest
 * level used: levels 1 and 2 cost a little (grade 4 at best), level 3 costs more (as a hint always did).
 */
export function takeHint(s: DrillRunState): DrillRunState {
  if (s.status !== 'user' || s.pending || s.hintLevel >= MAX_HINT_LEVEL) return s;
  const correct = bookMove(s);
  if (!correct) return s;
  const level = (s.hintLevel + 1) as 1 | 2 | 3;
  if (level < 3) return { ...s, hintLevel: level, softHints: s.softHints + (level === 1 ? 1 : 0) };
  return {
    ...s,
    hintLevel: 3,
    hints: s.hints + 1,
    softHints: Math.max(0, s.softHints - (s.hintLevel > 0 ? 1 : 0)),
    pending: { wrong: '', correct, wrongSquare: null, alsoGood: false },
  };
}

const PIECE_NAME: Record<string, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

export interface HintDetail {
  level: 1 | 2 | 3;
  /** "knight", "pawn", … */
  piece: string;
  from: string;
  /** Known from level 2. */
  to: string | null;
}

/** What the current hint level reveals, or null when no hint is active. */
export function hintDetail(s: DrillRunState): HintDetail | null {
  if (s.hintLevel === 0) return null;
  const correct = bookMove(s);
  if (!correct) return null;
  const sq = sanToSquares(s.node.fen, correct.san);
  if (!sq) return null;
  const piece = new Chess(s.node.fen).get(sq.from as Square)?.type ?? 'p';
  return { level: s.hintLevel, piece: PIECE_NAME[piece] ?? 'piece', from: sq.from, to: s.hintLevel >= 2 ? sq.to : null };
}

export function playOpponentMove(s: DrillRunState, rng: () => number): DrillRunState {
  if (s.status !== 'opponent') return s;
  let next: TreeNode | null = null;
  if (s.forced) next = s.node.children.find((c) => c.san === s.forced![s.path.length]) ?? null;
  next ??= pickWeighted(s.node.children, rng);
  if (!next) return { ...s, status: 'done' };
  return { ...s, node: next, path: [...s.path, next.san], status: statusFor(next, s.side) };
}

export function giveUp(s: DrillRunState): DrillRunState {
  return { ...s, gaveUp: true, status: 'done', pending: null };
}

export function runGrade(s: DrillRunState): Grade {
  return gradeRun({ mistakes: s.mistakes, hints: s.hints, softHints: s.softHints, gaveUp: s.gaveUp });
}

export function accuracy(correctFirstTry: number, userMoves: number): number {
  return userMoves === 0 ? 1 : correctFirstTry / userMoves;
}

/** Turn a SAN line into a chain-shaped tree (used for trap drills). */
export function chainTree(sans: readonly string[], comments: (san: string, i: number) => string): TreeNode {
  const chess = new Chess();
  const root: TreeNode = { san: '', fen: chess.fen(), ply: 0, comment: '', arrows: [], isMainLine: true, children: [] };
  let cur = root;
  sans.forEach((san, i) => {
    const m = chess.move(san);
    const node: TreeNode = {
      san: m.san, fen: chess.fen(), ply: i + 1, comment: comments(m.san, i), arrows: [], isMainLine: true, children: [],
    };
    cur.children.push(node);
    cur = node;
  });
  return root;
}

/** From/to squares (and promotion) for a SAN move in a position. */
export function sanToSquares(fen: string, san: string): { from: string; to: string; promotion?: string } | null {
  try {
    const m = new Chess(fen).move(san);
    return { from: m.from, to: m.to, promotion: m.promotion };
  } catch {
    return null;
  }
}

/**
 * Takes the learner back to the position before their last move, so they can think again. What was earned or
 * lost so far stays: mistakes, hints and a give-up are kept, so going back can never improve the grade.
 * `before` is the run state saved just before that move.
 */
export function takeBack(current: DrillRunState, before: DrillRunState): DrillRunState {
  return {
    ...before,
    mistakes: current.mistakes,
    hints: current.hints,
    softHints: current.softHints,
    gaveUp: current.gaveUp,
    pending: null,
    hintLevel: 0,
  };
}
