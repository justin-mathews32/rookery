import { Chess } from 'chess.js';
import { useEffect, useState } from 'react';
import { analyzePosition } from '@/engine/exploreEngine';
import type { PvLine, Score } from '@/engine/types';

export type PositionAnalysis =
  | { kind: 'thinking' }
  | { kind: 'ready'; lines: PvLine[]; depth: number; over: boolean }
  | { kind: 'error'; message: string };

/** Stockfish's top three moves for the position on the board (worker, capped depth and time, cached). */
export function usePositionAnalysis(fen: string): PositionAnalysis {
  const [state, setState] = useState<PositionAnalysis>({ kind: 'thinking' });
  useEffect(() => {
    const ctl = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new position starts a new search
    setState({ kind: 'thinking' });
    const timer = setTimeout(() => {
      analyzePosition(fen, 3, ctl.signal)
        .then((res) => {
          if (!res || ctl.signal.aborted) return;
          setState({ kind: 'ready', lines: res.lines, depth: res.depth, over: res.lines.length === 0 });
        })
        .catch((e: unknown) => {
          if (!ctl.signal.aborted)
            setState({
              kind: 'error',
              message: e instanceof Error ? e.message : 'The engine could not run.',
            });
        });
    }, 200);
    return () => {
      ctl.abort();
      clearTimeout(timer);
    };
  }, [fen]);
  return state;
}

/**
 * The engine's score for the position after `uci`, for a move that is not among the engine's own top lines
 * (so it can still be compared). Null until known, or when no such search is needed.
 */
export function usePlayedMoveScore(fen: string, uci: string | null, needed: boolean): Score | null {
  const [result, setResult] = useState<{ key: string; score: Score | null } | null>(null);
  const key = `${fen}|${uci}`;
  useEffect(() => {
    if (!needed || !uci) return;
    const ctl = new AbortController();
    let after: string;
    try {
      const c = new Chess(fen);
      c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      after = c.fen();
    } catch {
      return;
    }
    analyzePosition(after, 3, ctl.signal)
      .then((res) => {
        if (res && !ctl.signal.aborted) setResult({ key, score: res.lines[0]?.score ?? null });
      })
      .catch(() => undefined);
    return () => ctl.abort();
  }, [fen, uci, needed, key]);
  return needed && result?.key === key ? result.score : null;
}
