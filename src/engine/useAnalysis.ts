import { Chess } from 'chess.js';
import { useEffect, useState } from 'react';
import { getAnalysisEngine } from './EngineService';
import type { PvLine } from './types';

export interface AnalysisState {
  lines: PvLine[];
  /** Depth of the best line (0 when nothing yet). */
  depth: number;
  searching: boolean;
  error: string | null;
  /** Set when the position is over, so the UI can show the result instead of an evaluation. */
  terminal: null | { kind: 'checkmate'; winner: 'white' | 'black' } | { kind: 'draw' };
}

const IDLE: AnalysisState = { lines: [], depth: 0, searching: false, error: null, terminal: null };

export function terminalOf(fen: string): AnalysisState['terminal'] {
  const chess = new Chess(fen);
  if (chess.isCheckmate()) return { kind: 'checkmate', winner: chess.turn() === 'w' ? 'black' : 'white' };
  if (chess.isDraw() || chess.isStalemate()) return { kind: 'draw' };
  return null;
}

/**
 * Live engine analysis of a position. Waits `debounceMs` after the position stops changing before
 * starting a search, and cancels the previous search whenever the position changes, so scrubbing
 * through moves never queues up stale work.
 */
export function useAnalysis(
  fen: string,
  opts: { enabled: boolean; multiPv: number; depth: number; debounceMs?: number },
): AnalysisState {
  const { enabled, multiPv, depth, debounceMs = 150 } = opts;
  const [state, setState] = useState<AnalysisState>(IDLE);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const engine = getAnalysisEngine();
    const terminal = terminalOf(fen);
    if (terminal) {
      engine.cancel();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- derived from the position, which is an external input
      setState({ ...IDLE, terminal });
      return;
    }
    setState((s) => ({ ...s, searching: true, error: null, terminal: null }));
    const timer = setTimeout(() => {
      engine
        .search({
          fen,
          multiPv,
          limit: { depth },
          onInfo: (lines) => {
            if (alive) setState({ lines, depth: lines[0]?.depth ?? 0, searching: true, error: null, terminal: null });
          },
        })
        .then((res) => {
          if (alive && !res.cancelled) {
            setState({ lines: res.lines, depth: res.lines[0]?.depth ?? 0, searching: false, error: null, terminal: null });
          }
        })
        .catch((e: unknown) => {
          if (alive) setState({ ...IDLE, error: e instanceof Error ? e.message : String(e) });
        });
    }, debounceMs);
    return () => {
      alive = false;
      clearTimeout(timer);
      engine.cancel();
    };
  }, [fen, enabled, multiPv, depth, debounceMs]);

  return enabled ? state : IDLE;
}
