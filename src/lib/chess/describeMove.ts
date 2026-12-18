import { Chess, type Move, type Square } from 'chess.js';

const PIECE: Record<string, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

export type MoveKindId =
  | 'castle'
  | 'promotion'
  | 'check'
  | 'capture'
  | 'develop'
  | 'fianchetto'
  | 'centre'
  | 'break'
  | 'queen'
  | 'retreat'
  | 'king'
  | 'pawn'
  | 'piece';

export interface MoveKind {
  id: MoveKindId;
  label: string;
  /** One plain sentence for a beginner. */
  help: string;
}

export const MOVE_KINDS: Record<MoveKindId, MoveKind> = {
  castle: { id: 'castle', label: 'Castles', help: 'Tucks the king into safety and brings a rook toward the centre.' },
  promotion: { id: 'promotion', label: 'Promotion', help: 'A pawn reaches the last rank and becomes a stronger piece.' },
  check: { id: 'check', label: 'Check', help: 'Attacks the enemy king, which must respond at once.' },
  capture: { id: 'capture', label: 'Capture', help: 'Takes an enemy pawn or piece.' },
  develop: { id: 'develop', label: 'Develops', help: 'Brings a knight or bishop off its starting square into the game.' },
  fianchetto: { id: 'fianchetto', label: 'Fianchetto', help: 'Places a bishop on the long diagonal behind a pawn on b or g.' },
  centre: { id: 'centre', label: 'Centre pawn', help: 'A pawn move to d4, e4, d5 or e5 to take space in the middle.' },
  break: { id: 'break', label: 'Challenges a pawn', help: 'A pawn move that attacks an enemy pawn and tries to open lines.' },
  queen: { id: 'queen', label: 'Queen move', help: 'Moving the queen. Doing it early can lose time if she gets chased.' },
  retreat: { id: 'retreat', label: 'Retreat', help: 'A piece steps back toward its own side, often to stay safe.' },
  king: { id: 'king', label: 'King move', help: 'The king steps without castling, which usually costs the right to castle.' },
  pawn: { id: 'pawn', label: 'Pawn move', help: 'Pushes a pawn forward.' },
  piece: { id: 'piece', label: 'Piece move', help: 'Repositions a piece.' },
};

// Shown first to last; a move gets at most three.
const PRIORITY: MoveKindId[] = ['castle', 'promotion', 'check', 'capture', 'develop', 'fianchetto', 'centre', 'break', 'queen', 'retreat', 'king', 'pawn', 'piece'];

function attacksEnemyPawn(after: Chess, m: Move): boolean {
  const file = m.to.charCodeAt(0);
  const dir = m.color === 'w' ? 1 : -1;
  const rank = Number(m.to[1]) + dir;
  for (const f of [file - 1, file + 1]) {
    if (f < 97 || f > 104) continue;
    const p = after.get(`${String.fromCharCode(f)}${rank}` as Square);
    if (p && p.color !== m.color && p.type === 'p') return true;
  }
  return false;
}

/** Types of a move, from most to least notable. `fenBefore` is the position the move is played from. */
export function moveKinds(fenBefore: string, san: string): MoveKind[] {
  const board = new Chess(fenBefore);
  let m: Move;
  try {
    m = board.move(san);
  } catch {
    return [];
  }
  const homeRank = m.color === 'w' ? '1' : '8';
  const found = new Set<MoveKindId>();
  if (m.flags.includes('k') || m.flags.includes('q')) found.add('castle');
  if (m.promotion) found.add('promotion');
  if (m.san.includes('+') || m.san.includes('#')) found.add('check');
  if (m.captured) found.add('capture');
  if ((m.piece === 'n' || m.piece === 'b') && m.from[1] === homeRank) found.add('develop');
  if (m.piece === 'b' && ['b2', 'g2', 'b7', 'g7'].includes(m.to)) found.add('fianchetto');
  if (m.piece === 'p') {
    if (['d4', 'e4', 'd5', 'e5'].includes(m.to)) found.add('centre');
    if (attacksEnemyPawn(board, m)) found.add('break');
    if (found.size === 0) found.add('pawn');
  }
  if (m.piece === 'q' && !m.captured) found.add('queen');
  if (m.piece === 'k' && !found.has('castle')) found.add('king');
  if (!m.captured && m.piece !== 'p' && m.piece !== 'k') {
    const back = (r: string) => (m.color === 'w' ? Number(r) : 9 - Number(r));
    if (back(m.to[1]!) < back(m.from[1]!) && !found.has('develop')) found.add('retreat');
  }
  if (found.size === 0) found.add('piece');
  return PRIORITY.filter((k) => found.has(k)).slice(0, 3).map((k) => MOVE_KINDS[k]);
}

/** "takes the bishop on g4 with the queen", "develops the knight to c6", … (verb first, no subject). */
export function describeMove(fenBefore: string, san: string): string {
  const board = new Chess(fenBefore);
  let m: Move;
  try {
    m = board.move(san);
  } catch {
    return '';
  }
  let s: string;
  if (m.flags.includes('k')) s = 'castles short and tucks the king away';
  else if (m.flags.includes('q')) s = 'castles long';
  else if (m.captured) s = `takes the ${PIECE[m.captured]} on ${m.to} with the ${PIECE[m.piece]}`;
  else if (m.piece === 'p') {
    const centre = ['d4', 'e4', 'd5', 'e5'].includes(m.to);
    s = centre ? `puts a pawn on ${m.to} to fight for the centre` : `plays the ${m.from[0]}-pawn to ${m.to}`;
    const file = m.to.charCodeAt(0);
    const rank = Number(m.to[1]) + (m.color === 'w' ? 1 : -1);
    for (const f of [file - 1, file + 1]) {
      if (f < 97 || f > 104) continue;
      const sq = `${String.fromCharCode(f)}${rank}` as Square;
      const p = board.get(sq);
      if (p && p.color !== m.color && p.type !== 'p') s += `, attacking the ${PIECE[p.type]} on ${sq}`;
    }
  } else if ((m.piece === 'n' || m.piece === 'b') && m.from[1] === (m.color === 'w' ? '1' : '8')) s = `develops the ${PIECE[m.piece]} to ${m.to}`;
  else s = `moves the ${PIECE[m.piece]} to ${m.to}`;
  if (m.san.endsWith('#')) s += ' and it is checkmate';
  else if (m.san.endsWith('+')) s += ', giving check';
  return s;
}

