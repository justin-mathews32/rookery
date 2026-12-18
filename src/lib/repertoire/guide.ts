import { Chess } from 'chess.js';
import type { FrequencyData, Side, TreeNode } from '@/data/types';
import { describeMove, moveKinds, type MoveKind } from '@/lib/chess/describeMove';
import { epdOf, whoMoved } from './parse';

export type MoveRole = 'recommended' | 'also-good' | 'main-reply' | 'common-reply' | 'trap' | 'mistake' | 'not-in-book';

export interface GuideRow {
  san: string;
  uci: string;
  /** The curated move, when it is in the book. */
  book: TreeNode | null;
  /** Share of games (0..1) at the target rating band, when known. */
  share: number | null;
  games: number | null;
  kinds: MoveKind[];
  role: MoveRole;
  /** Plain-language explanation: the book comment, or a description of the move when it is not in the book. */
  explanation: string;
  plan?: string;
  /** Position after the move. */
  fenAfter: string;
}

export interface Guide {
  /** Who plays from this position. */
  mover: 'user' | 'opponent';
  rows: GuideRow[];
  /** Games behind the popularity numbers, or null when there is no data. */
  total: number | null;
}

export const ROLE_LABEL: Record<MoveRole, string> = {
  recommended: 'Recommended',
  'also-good': 'Also good',
  'main-reply': 'Main reply',
  'common-reply': 'Common reply',
  trap: 'Trap',
  mistake: 'Mistake',
  'not-in-book': 'Not in your book',
};

const MIN_GAMES = 50;

/**
 * Every move worth knowing about from `node`: the curated moves plus the other moves real players choose
 * here (from the popularity data), each with its type, how likely it is and an explanation.
 */
export function buildGuide(node: TreeNode, side: Side, freq: FrequencyData | null): Guide {
  const mover = whoMoved(node.ply + 1) === side ? 'user' : 'opponent';
  const pos = freq?.positions[epdOf(node.fen)];
  const usable = pos && pos.total >= MIN_GAMES ? pos : null;
  const rows: GuideRow[] = [];
  const seen = new Set<string>();

  const makeRow = (san: string, book: TreeNode | null, share: number | null, games: number | null): GuideRow | null => {
    const chess = new Chess(node.fen);
    let move;
    try {
      move = chess.move(san);
    } catch {
      return null;
    }
    const kinds = moveKinds(node.fen, move.san);
    const pct = share !== null ? Math.round(share * 100) : null;
    let role: MoveRole;
    if (!book) role = 'not-in-book';
    else if (book.avoid) role = 'mistake';
    else if (book.trap) role = 'trap';
    else if (mover === 'user') role = 'also-good';
    else role = 'common-reply';
    let explanation: string;
    if (book) explanation = book.comment;
    else {
      const what = describeMove(node.fen, move.san);
      const who = whoMoved(node.ply + 1) === 'white' ? 'White' : 'Black';
      explanation =
        `${who} ${what}.` +
        (pct !== null ? ` ${pct < 1 ? 'Under 1%' : `About ${pct}%`} of players at your level choose it here.` : '') +
        ' It is not part of your book, so there is no prepared answer. Try it on the analysis board to see how Stockfish rates it.';
    }
    return {
      san: move.san,
      uci: move.from + move.to + (move.promotion ?? ''),
      book,
      share,
      games,
      kinds,
      role,
      explanation,
      plan: book?.plan,
      fenAfter: chess.fen(),
    };
  };

  const bookBySan = new Map(node.children.map((c) => [c.san, c]));
  for (const m of usable?.moves ?? []) {
    const row = makeRow(m.san, bookBySan.get(m.san) ?? null, m.share, m.games);
    if (row && !seen.has(row.san)) {
      seen.add(row.san);
      rows.push(row);
    }
  }
  for (const c of node.children) {
    if (seen.has(c.san)) continue;
    const row = makeRow(c.san, c, c.frequency ?? null, c.frequencyGames ?? null);
    if (row) {
      seen.add(row.san);
      rows.push(row);
    }
  }

  // Order: your recommended move first, then by how often it is played; the rest of the book before unknown moves.
  const bookFirst = node.children.filter((c) => !c.avoid)[0]?.san;
  rows.sort((a, b) => {
    if (mover === 'user') {
      if (a.san === bookFirst) return -1;
      if (b.san === bookFirst) return 1;
    }
    return (b.share ?? -1) - (a.share ?? -1);
  });

  if (mover === 'user') {
    const rec = rows.find((r) => r.san === bookFirst);
    if (rec) rec.role = 'recommended';
  } else {
    const main = node.children[0]?.san;
    const r = rows.find((x) => x.san === main && x.role === 'common-reply');
    if (r) r.role = 'main-reply';
  }
  return { mover, rows, total: usable ? usable.total : null };
}
