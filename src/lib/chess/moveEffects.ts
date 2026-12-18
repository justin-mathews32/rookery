import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';

const NAME: Record<PieceSymbol, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const CENTER: Square[] = ['d4', 'e4', 'd5', 'e5'];
const FILES = 'abcdefgh';

/** The same position with `color` to move (no en passant), so we can ask what that side's pieces could do. */
function withTurn(fen: string, color: Color): Chess | null {
  const parts = fen.split(' ');
  parts[1] = color;
  parts[3] = '-';
  try {
    return new Chess(parts.join(' '));
  } catch {
    return null;
  }
}

/** Squares a piece could move to (ignoring whose turn it really is). */
function reach(fen: string, square: Square, color: Color): number {
  const c = withTurn(fen, color);
  if (!c) return 0;
  try {
    return c.moves({ square, verbose: true }).length;
  } catch {
    return 0;
  }
}

function pawnAttacks(sq: Square, color: Color): Square[] {
  const file = FILES.indexOf(sq[0]!);
  const rank = Number(sq[1]) + (color === 'w' ? 1 : -1);
  return [file - 1, file + 1].filter((f) => f >= 0 && f < 8 && rank >= 1 && rank <= 8).map((f) => `${FILES[f]}${rank}` as Square);
}

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function castlingSquaresClear(fen: string, color: Color, side: 'k' | 'q'): boolean {
  const c = new Chess(fen);
  const r = color === 'w' ? '1' : '8';
  const between = side === 'k' ? ['f', 'g'] : ['b', 'c', 'd'];
  return between.every((f) => !c.get(`${f}${r}` as Square));
}

/**
 * What a move concretely accomplishes, in plain words: the squares it controls, the lines it opens, what it
 * attacks or defends, whether it clears the way to castle. At most four, most notable first. Every sentence is
 * computed from the position, so it is always true of the move it is attached to.
 */
export function moveEffects(fenBefore: string, san: string): string[] {
  const before = new Chess(fenBefore);
  let m: Move;
  try {
    m = before.move(san);
  } catch {
    return [];
  }
  const afterFen = before.fen();
  const after = new Chess(afterFen);
  const me = m.color;
  const enemy: Color = me === 'w' ? 'b' : 'w';
  const out: string[] = [];

  if (m.flags.includes('k') || m.flags.includes('q')) {
    out.push(`Puts your king in a safer spot and brings the rook to ${m.flags.includes('k') ? (me === 'w' ? 'f1' : 'f8') : me === 'w' ? 'd1' : 'd8'}, where it joins the game.`);
  }

  if (m.promotion) out.push(`Turns the pawn into a ${NAME[m.promotion]}, the strongest thing it can become.`);
  if (m.captured) {
    const retakeable = after.attackers(m.to, enemy).length > 0;
    const got = NAME[m.captured];
    if (!retakeable) out.push(`Wins the ${got} on ${m.to}, and nothing can take your ${NAME[m.piece]} back.`);
    else if (VALUE[m.captured] > VALUE[m.piece]) out.push(`Takes the ${got} on ${m.to}; even if it is retaken you come out ahead.`);
    else if (VALUE[m.captured] === VALUE[m.piece]) out.push(`Takes the ${got} on ${m.to}; if it is retaken, that is an even trade.`);
    else out.push(`Takes the ${got} on ${m.to}.`);
  }
  if (m.san.endsWith('#')) out.push('It is checkmate.');
  else if (m.san.endsWith('+')) out.push('Gives check, so your opponent must answer it right away.');

  // Space and control of the center.
  if (m.piece === 'p') {
    const attacked = pawnAttacks(m.to, me);
    if (CENTER.includes(m.to)) out.push(`Takes space in the center; the pawn guards ${joinList(attacked)}.`);
    else if (!m.captured) out.push(`Gains space and guards ${joinList(attacked)}.`);
  } else if (m.piece !== 'k') {
    const eyed = CENTER.filter((sq) => after.attackers(sq, me).some((a) => a === m.to) && !before.attackers(sq, me).some((a) => a === m.from));
    if (eyed.length) out.push(`Aims at the center: it now eyes ${joinList(eyed)}.`);
  }

  // Development and activity.
  if ((m.piece === 'n' || m.piece === 'b') && m.from[1] === (me === 'w' ? '1' : '8')) {
    const n = reach(afterFen, m.to, me);
    out.push(`Brings the ${NAME[m.piece]} into play: from ${m.to} it can reach ${n} square${n === 1 ? '' : 's'}.`);
  }

  // Lines opened for your other pieces.
  const beforeFen = fenBefore;
  const opened: string[] = [];
  for (const row of after.board()) {
    for (const p of row) {
      if (!p || p.color !== me || p.square === m.to || !['b', 'q', 'r'].includes(p.type)) continue;
      const gained = reach(afterFen, p.square, me) - reach(beforeFen, p.square, me);
      if (gained >= 2) opened.push(`your ${NAME[p.type]} on ${p.square}`);
    }
  }
  if (opened.length && m.piece !== 'k') out.push(`Opens lines for ${joinList(opened.slice(0, 2))}.`);

  // Threats made by the moved piece.
  if (m.piece !== 'p' || !m.captured) {
    const targets: string[] = [];
    for (const row of after.board()) {
      for (const p of row) {
        if (!p || p.color !== enemy || p.type === 'k') continue;
        const attackedByMover = after.attackers(p.square, me).includes(m.to);
        if (!attackedByMover) continue;
        const defended = after.attackers(p.square, enemy).length > 0;
        if (!defended || VALUE[p.type] > VALUE[m.piece]) targets.push(`${NAME[p.type]} on ${p.square}${defended ? '' : ' (it has no defender)'}`);
      }
    }
    if (targets.length) out.push(`Creates a threat against the ${joinList(targets.slice(0, 2))}.`);
  }

  // Defense: a piece of yours that was attacked and unprotected is now protected.
  const defended: string[] = [];
  for (const row of after.board()) {
    for (const p of row) {
      if (!p || p.color !== me || p.type === 'k' || p.square === m.to) continue;
      const attacked = before.attackers(p.square, enemy).length > 0 || after.attackers(p.square, enemy).length > 0;
      const wasProtected = new Chess(beforeFen).attackers(p.square, me).length > 0;
      const nowProtected = after.attackers(p.square, me).length > 0;
      if (attacked && !wasProtected && nowProtected) defended.push(`${NAME[p.type]} on ${p.square}`);
    }
  }
  if (defended.length) out.push(`Defends your ${joinList(defended.slice(0, 2))}, which was under attack.`);

  // Castling prospects.
  const rights = before.getCastlingRights(me);
  for (const side of ['k', 'q'] as const) {
    if (!rights[side] || m.flags.includes('k') || m.flags.includes('q')) continue;
    if (!castlingSquaresClear(beforeFen, me, side) && castlingSquaresClear(afterFen, me, side)) {
      out.push(`Clears the way to castle ${side === 'k' ? 'short' : 'long'}.`);
    }
  }

  if (m.piece === 'b' && ['b2', 'g2', 'b7', 'g7'].includes(m.to)) out.push('Puts the bishop on the long diagonal, where it eyes the far side of the board.');

  return out.slice(0, 4);
}
