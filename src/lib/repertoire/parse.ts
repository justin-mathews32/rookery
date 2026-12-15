import { Chess } from 'chess.js';
import type { Arrow, ArrowColor, OpeningSource, TreeNode } from '@/data/types';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const SQUARE = /^[a-h][1-8]$/;
const COLORS: ArrowColor[] = ['green', 'red', 'blue', 'yellow'];

export class RepertoireError extends Error {
  constructor(
    public readonly openingId: string,
    message: string,
  ) {
    super(`[${openingId}] ${message}`);
  }
}

type Token = { kind: 'move' | 'open' | 'close' | 'comment'; text: string };

function tokenize(line: string, id: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < line.length) {
    const c = line[i]!;
    if (/\s/.test(c)) {
      i++;
    } else if (c === '{') {
      const end = line.indexOf('}', i);
      if (end < 0) throw new RepertoireError(id, 'unterminated { comment');
      out.push({ kind: 'comment', text: line.slice(i + 1, end).trim() });
      i = end + 1;
    } else if (c === '(') {
      out.push({ kind: 'open', text: c });
      i++;
    } else if (c === ')') {
      out.push({ kind: 'close', text: c });
      i++;
    } else {
      let j = i;
      while (j < line.length && !/[\s(){}]/.test(line[j]!)) j++;
      let word = line.slice(i, j);
      i = j;
      word = word.replace(/^\d+\.+/, ''); // "12." / "12..." / "1.e4"
      word = word.replace(/[!?]+$/, ''); // annotation glyphs
      if (!word || word.startsWith('$') || word === '*' || /^(1-0|0-1|1\/2-1\/2)$/.test(word)) continue;
      out.push({ kind: 'move', text: word });
    }
  }
  return out;
}

interface Annotation {
  comment: string;
  plan?: string;
  arrows: Arrow[];
  trap?: string;
  avoid?: boolean;
}

export function parseAnnotation(raw: string, id: string, where: string): Annotation {
  const ann: Annotation = { comment: '', arrows: [] };
  const parts = raw.split(/\s\|\s/).map((p) => p.trim()).filter(Boolean);
  parts.forEach((part, idx) => {
    if (part === 'avoid') {
      ann.avoid = true;
      return;
    }
    const m = /^(plan|arrow|trap):\s*(.*)$/s.exec(part);
    if (!m) {
      if (idx !== 0) throw new RepertoireError(id, `unknown annotation segment "${part}" at ${where}`);
      ann.comment = part;
      return;
    }
    const [, key, value] = m as unknown as [string, string, string];
    if (key === 'plan') ann.plan = value;
    else if (key === 'trap') ann.trap = value.trim();
    else {
      const [squares, color = 'green'] = value.trim().split(/\s+/);
      const from = squares?.slice(0, 2) ?? '';
      const to = squares?.slice(2, 4) ?? '';
      if (!SQUARE.test(from) || !SQUARE.test(to) || squares?.length !== 4) {
        throw new RepertoireError(id, `bad arrow "${value}" at ${where}`);
      }
      if (!COLORS.includes(color as ArrowColor)) throw new RepertoireError(id, `bad arrow colour "${color}" at ${where}`);
      ann.arrows.push({ from, to, color: color as ArrowColor });
    }
  });
  return ann;
}

function stripMarks(san: string): string {
  return san.replace(/[+#]/g, '');
}

function makeRoot(fen: string): TreeNode {
  return { san: '', fen, ply: 0, comment: '', arrows: [], isMainLine: true, children: [] };
}

/**
 * Parse PGN-style movetext (with variations and `{}` annotations) into a move tree.
 * Throws RepertoireError on any illegal, ambiguous or mistyped move.
 */
export function parseMovetext(id: string, line: string, startFen: string = START_FEN): TreeNode {
  const tokens = tokenize(line, id);
  const root = makeRoot(startFen);
  let i = 0;

  const addChild = (parent: TreeNode, text: string): TreeNode => {
    const chess = new Chess(parent.fen);
    let move;
    try {
      move = chess.move(text);
    } catch {
      throw new RepertoireError(id, `illegal move "${text}" at ply ${parent.ply + 1} (position ${parent.fen})`);
    }
    if (stripMarks(move.san) !== stripMarks(text)) {
      throw new RepertoireError(id, `write "${move.san}" instead of "${text}" at ply ${parent.ply + 1}`);
    }
    if (parent.children.some((c) => c.san === move.san)) {
      throw new RepertoireError(id, `duplicate branch "${move.san}" at ply ${parent.ply + 1}`);
    }
    const node: TreeNode = {
      san: move.san,
      fen: chess.fen(),
      ply: parent.ply + 1,
      comment: '',
      arrows: [],
      isMainLine: false,
      children: [],
    };
    parent.children.push(node);
    return node;
  };

  const parseSeq = (start: TreeNode, nested: boolean): void => {
    let cur = start;
    let last: TreeNode | null = null;
    let lastParent: TreeNode = start;
    const annotated = new Set<TreeNode>();
    while (i < tokens.length) {
      const t = tokens[i++]!;
      switch (t.kind) {
        case 'close':
          if (!nested) throw new RepertoireError(id, 'unbalanced ")"');
          return;
        case 'open':
          if (!last) throw new RepertoireError(id, 'variation "(" before any move');
          parseSeq(lastParent, true);
          break;
        case 'comment': {
          if (!last && nested) throw new RepertoireError(id, 'annotation right after "(" — put it after the first move');
          const target = last ?? start;
          if (annotated.has(target)) throw new RepertoireError(id, `two annotations on "${target.san || 'root'}"`);
          annotated.add(target);
          const a = parseAnnotation(t.text, id, `after ${target.san || 'start'} (ply ${target.ply})`);
          target.comment = a.comment;
          target.plan = a.plan;
          target.arrows = a.arrows;
          target.trap = a.trap;
          if (a.avoid) target.avoid = true;
          break;
        }
        case 'move':
          last = addChild(cur, t.text);
          lastParent = cur;
          cur = last;
          break;
      }
    }
    if (nested) throw new RepertoireError(id, 'unterminated "(" variation');
  };

  parseSeq(root, false);

  // Main line = first child at every level.
  let n: TreeNode | undefined = root;
  while (n) {
    n.isMainLine = true;
    n = n.children[0];
  }
  return root;
}

export function whoMoved(ply: number, startFen: string = START_FEN): 'white' | 'black' {
  const startsWhite = startFen.split(' ')[1] !== 'b';
  return (ply % 2 === 1) === startsWhite ? 'white' : 'black';
}

export function sourceStartFen(_s: OpeningSource): string {
  return START_FEN;
}

/** Depth-first walk. */
export function walk(node: TreeNode, fn: (n: TreeNode, parent: TreeNode | null) => void, parent: TreeNode | null = null): void {
  fn(node, parent);
  for (const c of node.children) walk(c, fn, node);
}

export function countNodes(root: TreeNode): number {
  let n = 0;
  walk(root, () => n++);
  return n - 1;
}

export function epdOf(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}
