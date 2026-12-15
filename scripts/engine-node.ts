// Node-side Stockfish (lite single-threaded WASM) for build scripts. Not used by the browser app.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

export interface NodeEval {
  /** Centipawns from White's point of view (mate scores mapped to ±100000). */
  cp: number;
  mate?: number;
  best: string;
  pv: string[];
  depth: number;
}

interface StockfishNode {
  processCommand(cmd: string): void;
  terminate(): void;
}

export class NodeEngine {
  private sf: StockfishNode;
  private listener: ((line: string) => void) | null = null;
  private ready: Promise<void>;

  constructor() {
    const factory = require('stockfish') as (engine: string, cb: (line: string) => void) => StockfishNode;
    this.sf = factory('lite-single', (line: string) => this.listener?.(line));
    this.ready = this.cmdWait('uci', 'uciok').then(() => this.cmdWait('isready', 'readyok'));
  }

  private cmdWait(cmd: string, until: string): Promise<void> {
    return new Promise((resolve) => {
      const prev = this.listener;
      this.listener = (line) => {
        if (line.startsWith(until)) {
          this.listener = prev;
          resolve();
        }
      };
      this.sf.processCommand(cmd);
    });
  }

  async eval(fen: string, depth = 14): Promise<NodeEval> {
    await this.ready;
    const turn = fen.split(' ')[1] === 'b' ? -1 : 1;
    return new Promise((resolve) => {
      let last: NodeEval = { cp: 0, best: '', pv: [], depth: 0 };
      this.listener = (line) => {
        const m = /^info depth (\d+) .*?score (cp|mate) (-?\d+).*? pv (.+)$/.exec(line);
        if (m && !/bound/.test(line) && !/multipv [2-9]/.test(line)) {
          const v = Number(m[3]) * turn;
          last = {
            depth: Number(m[1]),
            cp: m[2] === 'mate' ? (v > 0 ? 100000 - Math.abs(v) : -100000 + Math.abs(v)) : v,
            mate: m[2] === 'mate' ? v : undefined,
            best: m[4]!.split(' ')[0]!,
            pv: m[4]!.split(' '),
          };
        }
        if (line.startsWith('bestmove')) {
          this.listener = null;
          if (!last.best) last.best = line.split(' ')[1] ?? '';
          resolve(last);
        }
      };
      this.sf.processCommand('position fen ' + fen);
      this.sf.processCommand('go depth ' + depth);
    });
  }

  /** Multi-line search with optional strength options. Scores are White-POV; lines sorted by multipv. */
  async search(
    fen: string,
    opts: { depth: number; multiPv: number; uciElo?: number; movetimeMs?: number },
  ): Promise<{ multipv: number; cp: number; mate?: number; pv: string[] }[]> {
    await this.ready;
    this.sf.processCommand(`setoption name MultiPV value ${opts.multiPv}`);
    if (opts.uciElo) {
      this.sf.processCommand('setoption name UCI_LimitStrength value true');
      this.sf.processCommand(`setoption name UCI_Elo value ${opts.uciElo}`);
    } else {
      this.sf.processCommand('setoption name UCI_LimitStrength value false');
    }
    const turn = fen.split(' ')[1] === 'b' ? -1 : 1;
    return new Promise((resolve) => {
      const lines = new Map<number, { multipv: number; cp: number; mate?: number; pv: string[]; depth: number }>();
      this.listener = (line) => {
        const m = /^info depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+).*? pv (.+)$/.exec(line);
        if (m && !/bound/.test(line)) {
          const idx = Number(m[2]);
          const d = Number(m[1]);
          const prev = lines.get(idx);
          if (!prev || d >= prev.depth) {
            const v = Number(m[4]) * turn;
            lines.set(idx, {
              depth: d,
              multipv: idx,
              cp: m[3] === 'mate' ? (v > 0 ? 100000 - Math.abs(v) : -100000 + Math.abs(v)) : v,
              mate: m[3] === 'mate' ? v : undefined,
              pv: m[5]!.split(' '),
            });
          }
        }
        if (line.startsWith('bestmove')) {
          this.listener = null;
          resolve([...lines.values()].sort((a, b) => a.multipv - b.multipv));
        }
      };
      this.sf.processCommand('position fen ' + fen);
      this.sf.processCommand(opts.movetimeMs ? `go depth ${opts.depth} movetime ${opts.movetimeMs}` : `go depth ${opts.depth}`);
    });
  }

  dispose() {
    this.sf.terminate();
  }
}

export function fmtEval(e: NodeEval): string {
  if (e.mate !== undefined) return `M${e.mate}`;
  return (e.cp >= 0 ? '+' : '') + (e.cp / 100).toFixed(2);
}
