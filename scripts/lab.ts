// Dev helper: evaluate every position of a SAN line. Usage: npx tsx scripts/lab.ts "e4 e5 Nf3" [depth] [startFen]
import { Chess } from 'chess.js';
import { NodeEngine, fmtEval } from './engine-node';

async function main() {
  const compact = process.argv.includes('--compact');
  const out: string[] = [];
  const line = process.argv[2] ?? '';
  const depth = Number(process.argv[3] ?? 14);
  const fenArg = process.argv[4];
  const chess = new Chess(fenArg && !fenArg.startsWith('--') ? fenArg : undefined);
  const eng = new NodeEngine();
  const e0 = await eng.eval(chess.fen(), depth);
  if (!compact) console.log(`start  ${fmtEval(e0)}  best ${e0.best}`);
  for (const tok of line.replace(/\d+\.+/g, ' ').split(/\s+/).filter(Boolean)) {
    let m;
    try {
      m = chess.move(tok);
    } catch {
      console.log(`ILLEGAL: ${tok}`);
      break;
    }
    const e = await eng.eval(chess.fen(), depth);
    const best = new Chess(chess.fen());
    let bestSan = e.best;
    try {
      bestSan = best.move({ from: e.best.slice(0, 2), to: e.best.slice(2, 4), promotion: e.best[4] }).san;
    } catch {
      /* terminal */
    }
    if (compact) { out.push(`${m.san} ${fmtEval(e)}`); continue; }
    console.log(`${String(chess.moveNumber() - (chess.turn() === 'w' ? 1 : 0)).padStart(2)}${chess.turn() === 'w' ? '...' : '.'} ${m.san.padEnd(7)} ${fmtEval(e).padStart(7)}  best next: ${bestSan}  (${e.pv.slice(0, 5).join(' ')})`);
  }
  if (compact) console.log(out.join(' | '));
  eng.dispose();
}
main();
