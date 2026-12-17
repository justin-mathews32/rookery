// Generates src/data/repertoire/branches.auto.ts: for every popular opponent reply the curated trees do not
// cover (see fetch-frequencies), add the reply plus Stockfish's best answer with a short explanation.
// Hand-written entries in branches.ts (HAND_BRANCHES) are respected and never regenerated.
// Usage: npx tsx scripts/gen-branches.ts [--min=0.1] [--depth=16] [--only=<openingId>]
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess, type Move } from 'chess.js';
import type { BranchSource, FrequencyData } from '../src/data/types';
import { HAND_BRANCHES } from '../src/data/repertoire/branches';
import { OPENING_SOURCES, TRAP_SOURCES } from '../src/data/repertoire/index';
import { compileAll } from '../src/lib/repertoire/compile';
import { epdOf, whoMoved } from '../src/lib/repertoire/parse';
import type { TreeNode } from '../src/data/types';
import { NodeEngine } from './engine-node';

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1];
const MIN = Number(arg('min') ?? 0.1);
const DEPTH = Number(arg('depth') ?? 16);
const only = arg('only');

const PIECE: Record<string, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function numbered(sans: string[]): string {
  return sans.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${s}` : s)).join(' ');
}

/** "takes the bishop on g4 with the queen", "develops the knight to c6" … */
function describe(m: Move, after: Chess): string {
  let s: string;
  if (m.flags.includes('k')) s = 'castles short and tucks the king away';
  else if (m.flags.includes('q')) s = 'castles long';
  else if (m.captured) s = `takes the ${PIECE[m.captured]} on ${m.to} with the ${PIECE[m.piece]}`;
  else if (m.piece === 'p') {
    const centre = ['d4', 'e4', 'd5', 'e5'].includes(m.to);
    s = centre ? `puts a pawn on ${m.to} to fight for the centre` : `plays the ${m.from[0]}-pawn to ${m.to}`;
    // Does the pawn now attack something?
    const file = m.to.charCodeAt(0);
    const dir = m.color === 'w' ? 1 : -1;
    const rank = Number(m.to[1]) + dir;
    for (const f of [file - 1, file + 1]) {
      if (f < 97 || f > 104) continue;
      const sq = `${String.fromCharCode(f)}${rank}` as Parameters<Chess['get']>[0];
      const p = after.get(sq);
      if (p && p.color !== m.color && p.type !== 'p') s += `, attacking the ${PIECE[p.type]} on ${sq}`;
    }
  } else if ((m.piece === 'n' || m.piece === 'b') && m.from[1] === (m.color === 'w' ? '1' : '8'))
    s = `develops the ${PIECE[m.piece]} to ${m.to}`;
  else if (m.piece === 'q') s = `moves the queen to ${m.to}`;
  else if (m.piece === 'k') s = `moves the king to ${m.to}`;
  else s = `moves the ${PIECE[m.piece]} to ${m.to}`;
  if (m.san.endsWith('#')) s += ' and it is checkmate';
  else if (m.san.endsWith('+')) s += ', giving check';
  return s;
}

function evalPhrase(userCp: number, mate?: number): string {
  if (mate !== undefined) return 'Stockfish sees a forced mate for you here.';
  const pawns = (userCp / 100).toFixed(1);
  if (userCp >= 300) return `Stockfish rates this as winning for you (about +${pawns}).`;
  if (userCp >= 150) return `Stockfish rates you as clearly better (about +${pawns}).`;
  if (userCp >= 50) return `Stockfish rates you as slightly better (about +${pawns}).`;
  if (userCp > -50) return 'The position is roughly equal, so keep developing and play solid chess.';
  return `Stockfish rates you a little worse (about ${pawns}), so play carefully.`;
}

function uciToMove(fen: string, uci: string): Move | null {
  try {
    return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  } catch {
    return null;
  }
}

async function main() {
  const data = JSON.parse(readFileSync('src/data/frequencies.json', 'utf8')) as FrequencyData;
  const { openings, errors } = compileAll(OPENING_SOURCES, TRAP_SOURCES, HAND_BRANCHES);
  if (errors.length) throw new Error(`repertoire has errors: ${errors[0]!.message}`);
  const eng = new NodeEngine();
  const out: BranchSource[] = [];
  let skipped = 0;

  for (const o of openings) {
    if (only && o.id !== only) continue;
    const opp = o.side === 'white' ? 'black' : 'white';
    const oppName = cap(opp);
    const jobs: { path: string[]; fen: string; san: string; share: number }[] = [];
    const stack: string[] = [];
    const rec = (n: TreeNode) => {
      if (n.san) stack.push(n.san);
      if (n.children.length > 0 && whoMoved(n.ply + 1) !== o.side) {
        const pos = data.positions[epdOf(n.fen)];
        if (pos && pos.total >= 50)
          for (const m of pos.moves)
            if (m.share > MIN && !n.children.some((c) => c.san === m.san))
              jobs.push({ path: [...stack], fen: n.fen, san: m.san, share: m.share });
      }
      for (const c of n.children) rec(c);
      if (n.san) stack.pop();
    };
    rec(o.tree);

    for (const j of jobs) {
      const board = new Chess(j.fen);
      const oppMove = board.move(j.san);
      const afterOpp = new Chess(board.fen());
      if (afterOpp.isGameOver()) {
        skipped++;
        continue;
      }
      const [before] = await eng.search(j.fen, { depth: DEPTH, multiPv: 1 });
      const [best] = await eng.search(afterOpp.fen(), { depth: DEPTH, multiPv: 1 });
      const userMove = best ? uciToMove(afterOpp.fen(), best.pv[0]!) : null;
      if (!best || !userMove) {
        skipped++;
        continue;
      }
      const afterUser = new Chess(afterOpp.fen());
      afterUser.move(userMove.san);
      const userCp = o.side === 'white' ? best.cp : -best.cp;
      const mate = best.mate !== undefined ? (o.side === 'white' ? best.mate : -best.mate) : undefined;
      const beforeCp = before ? (o.side === 'white' ? before.cp : -before.cp) : 0;
      const mistake = userCp - beforeCp >= 100 && userCp >= 50;
      const pct = Math.round(j.share * 100);

      const oppClause = describe(oppMove, afterOpp);
      const userClause = describe(userMove, afterUser);
      const oppComment = `${oppName} ${oppClause}.${mistake ? ' This is a mistake, so you can punish it.' : ''} About ${pct}% of players at your level choose this here.`;
      const plan = `Play ${userMove.san}, which ${userClause}.${mistake ? " It is Stockfish's top choice." : ''}`;
      const userComment = `${cap(userClause)}. ${evalPhrase(userCp, mate)}`;
      const clean = (t: string) => t.replace(/[{}|]/g, '');

      const n = j.path.length;
      const num = Math.floor(n / 2) + 1;
      const oppTok = n % 2 === 0 ? `${num}. ${oppMove.san}` : `${num}... ${oppMove.san}`;
      const userTok = n % 2 === 0 ? userMove.san : `${num + 1}. ${userMove.san}`;
      const arrow = `${userMove.from}${userMove.to}`;
      const add = `${oppTok} {${clean(oppComment)} | plan: ${clean(plan)}} ${userTok} {${clean(userComment)} | arrow: ${arrow} green}`;
      out.push({ id: o.id, at: numbered(j.path), add });
    }
    console.log(`${o.id}: ${jobs.length}`);
  }
  eng.dispose();
  if (only) {
    console.log(JSON.stringify(out.slice(0, 3), null, 1));
    return;
  }
  const body = out.map((b) => `  ${JSON.stringify(b)},`).join('\n');
  writeFileSync(
    'src/data/repertoire/branches.auto.ts',
    `import type { BranchSource } from '../types';\n\n// GENERATED by scripts/gen-branches.ts (npm run build:data -- --only=branches). Do not edit by hand:\n// write a replacement in branches.ts (HAND_BRANCHES) instead.\n\nexport const AUTO_BRANCHES: BranchSource[] = [\n${body}\n];\n`,
  );
  console.log(`wrote ${out.length} branches (${skipped} skipped)`);
}
main();
