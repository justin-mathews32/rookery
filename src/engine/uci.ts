import type { PvLine, SpinRange } from './types';

export type Turn = 'w' | 'b';

/**
 * Parse a UCI `info` line into a PvLine with the score converted to White's point of view.
 * Returns null for lines that carry no usable evaluation (currmove, strings, bound-only scores).
 */
export function parseInfo(line: string, turn: Turn): PvLine | null {
  if (!line.startsWith('info ') || line.startsWith('info string')) return null;
  const t = line.split(/\s+/);
  let depth: number | undefined;
  let seldepth: number | undefined;
  let multipv = 1;
  let score: PvLine['score'] | undefined;
  let bounded = false;
  let nodes: number | undefined;
  let nps: number | undefined;
  let timeMs: number | undefined;
  let pv: string[] = [];

  for (let i = 1; i < t.length; i++) {
    switch (t[i]) {
      case 'depth': depth = Number(t[++i]); break;
      case 'seldepth': seldepth = Number(t[++i]); break;
      case 'multipv': multipv = Number(t[++i]); break;
      case 'nodes': nodes = Number(t[++i]); break;
      case 'nps': nps = Number(t[++i]); break;
      case 'time': timeMs = Number(t[++i]); break;
      case 'score': {
        const kind = t[++i];
        const value = Number(t[++i]);
        if (kind === 'cp' || kind === 'mate') {
          const sign = turn === 'w' ? 1 : -1;
          score = { kind, value: value * sign };
        }
        break;
      }
      case 'lowerbound':
      case 'upperbound':
        bounded = true;
        break;
      case 'pv':
        pv = t.slice(i + 1);
        i = t.length;
        break;
      default:
        break;
    }
  }
  if (depth === undefined || !score || bounded || pv.length === 0) return null;
  return { multipv, depth, seldepth, score, pv, nodes, nps, timeMs };
}

export interface BestMove {
  move: string | null;
  ponder?: string;
}

export function parseBestMove(line: string): BestMove | null {
  if (!line.startsWith('bestmove')) return null;
  const t = line.split(/\s+/);
  const move = t[1];
  const ponderIdx = t.indexOf('ponder');
  return {
    move: !move || move === '(none)' || move === '0000' ? null : move,
    ponder: ponderIdx >= 0 ? t[ponderIdx + 1] : undefined,
  };
}

/** `option name Skill Level type spin default 20 min 0 max 20` -> ['Skill Level', {…}] */
export function parseSpinOption(line: string): [string, SpinRange] | null {
  const m = /^option name (.+?) type spin default (-?\d+) min (-?\d+) max (-?\d+)/.exec(line);
  if (!m) return null;
  return [m[1]!, { default: Number(m[2]), min: Number(m[3]), max: Number(m[4]) }];
}

export function parseIdName(line: string): string | null {
  const m = /^id name (.+)$/.exec(line);
  return m ? m[1]! : null;
}
