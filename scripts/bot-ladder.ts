// Plays bot levels against each other to check that stronger levels reliably beat weaker ones.
// Usage: npx tsx scripts/bot-ladder.ts [--games=8] [--only=bot-800,bot-1000]
import { Chess } from 'chess.js';
import { BOT_LEVELS, selectBotMove, toCandidates, type BotLevel } from '../src/engine/bots';
import { seededRng } from '../src/lib/repertoire/tree';
import { NodeEngine } from './engine-node';

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const games = Number(arg('games') ?? 8);
const only = arg('only')?.split(',');

const OPENINGS = ['e4 e5 Nf3 Nc6', 'd4 d5 c4 e6', 'e4 c5 Nf3 d6', 'd4 Nf6 c4 g6', 'e4 e6 d4 d5', 'c4 e5 Nc3 Nf6', 'e4 c6 d4 d5', 'Nf3 d5 g3 Nf6'];

async function botMove(eng: NodeEngine, fen: string, level: BotLevel, rng: () => number): Promise<string | null> {
  const lines = await eng.search(fen, { depth: level.depth, multiPv: level.multiPv, uciElo: level.uciElo, movetimeMs: level.movetimeMs });
  const turn = fen.split(' ')[1] === 'b' ? 'b' : 'w';
  const cands = toCandidates(
    lines.map((l) => ({ multipv: l.multipv, depth: 0, score: l.mate !== undefined ? { kind: 'mate' as const, value: l.mate } : { kind: 'cp' as const, value: l.cp }, pv: l.pv })),
    turn,
  );
  return selectBotMove(cands, level, rng);
}

/** Returns 1 if white wins, 0 if black wins, 0.5 for a draw. */
async function playGame(eng: NodeEngine, white: BotLevel, black: BotLevel, opening: string, rng: () => number): Promise<number> {
  const chess = new Chess();
  for (const m of opening.split(' ')) chess.move(m);
  for (let ply = 0; ply < 160 && !chess.isGameOver(); ply++) {
    const lvl = chess.turn() === 'w' ? white : black;
    const uci = await botMove(eng, chess.fen(), lvl, rng);
    if (!uci) break;
    chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  }
  if (chess.isCheckmate()) return chess.turn() === 'w' ? 0 : 1;
  if (chess.isGameOver()) return 0.5;
  // adjudicate by material after the move cap
  const val: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  let diff = 0;
  for (const row of chess.board()) for (const sq of row) if (sq) diff += (sq.color === 'w' ? 1 : -1) * val[sq.type]!;
  return diff > 3 ? 1 : diff < -3 ? 0 : 0.5;
}

async function main() {
  const levels = BOT_LEVELS.filter((l) => !only || only.includes(l.id));
  const eng = new NodeEngine();
  const rng = seededRng(2024);
  console.log(`games per pairing: ${games}`);
  for (let i = 1; i < levels.length; i++) {
    const weak = levels[i - 1]!;
    const strong = levels[i]!;
    let strongScore = 0;
    for (let g = 0; g < games; g++) {
      const opening = OPENINGS[g % OPENINGS.length]!;
      const strongWhite = g % 2 === 0;
      const r = await playGame(eng, strongWhite ? strong : weak, strongWhite ? weak : strong, opening, rng);
      strongScore += strongWhite ? r : 1 - r;
    }
    const pct = Math.round((strongScore / games) * 100);
    console.log(`${strong.name.padEnd(14)} (${strong.approxElo}) vs ${weak.name.padEnd(14)} (${weak.approxElo}): ${strongScore}/${games} = ${pct}%  ${pct >= 62 ? 'ok' : 'WEAK SEPARATION'}`);
  }
  eng.dispose();
  process.exit(0);
}
main();
