import { useEffect, useState } from 'react';
import { analyzePosition } from '@/engine/exploreEngine';
import type { PvLine } from '@/engine/types';
import { classifyMove, type EngineLine, type MoveAnalysis } from '@/lib/review/classify';
import { explainMove, uciToSan, type Explanation, type Popularity } from '@/lib/explore/explain';
import type { RepliesState } from './useReplies';

export interface MoveToCheck {
  fenBefore: string;
  fenAfter: string;
  san: string;
  uci: string;
  mover: 'white' | 'black';
}

export type MoveCheckState =
  | { kind: 'idle' }
  | { kind: 'thinking' }
  | { kind: 'error'; message: string }
  | {
      kind: 'ready';
      analysis: MoveAnalysis;
      explanation: Explanation;
      depth: number;
      bestSan: string | null;
      before: PvLine[];
    };

function popularityOf(replies: RepliesState, uci: string): Popularity {
  if (replies.kind === 'loading') return { kind: 'loading' };
  if (replies.kind !== 'ready') return { kind: 'unavailable' };
  const i = replies.view.moves.findIndex((m) => m.uci === uci);
  const m = replies.view.moves[i];
  if (!m) return { kind: 'not-listed', total: replies.view.movesTotal };
  return { kind: 'listed', share: m.share, games: m.games, rank: i + 1, total: replies.view.movesTotal };
}

const toLine = (l: PvLine): EngineLine => ({ score: l.score, pv: l.pv });

/**
 * Checks the move just played with Stockfish (in a worker, capped depth and time): the engine's top moves before
 * it, and the position after it when the move was not among them. Combined with how often real players choose
 * the move, it becomes a verdict plus a plain-language explanation.
 */
export function useMoveCheck(
  move: MoveToCheck | null,
  replies: RepliesState,
  bandLabel: string,
  ply: number,
): MoveCheckState {
  const [state, setState] = useState<MoveCheckState>({ kind: 'idle' });

  const key = move ? `${move.fenAfter}|${move.uci}` : '';
  const popularityKey =
    replies.kind === 'ready' ? `${replies.view.source}:${replies.view.total}` : replies.kind;

  useEffect(() => {
    if (!move) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- no move to check
      setState({ kind: 'idle' });
      return;
    }
    const ctl = new AbortController();
    setState({ kind: 'thinking' });
    (async () => {
      try {
        const before = await analyzePosition(move.fenBefore, 3, ctl.signal);
        if (!before || ctl.signal.aborted) return;
        let after: EngineLine | null = null;
        const played = before.lines.find((l) => l.pv[0] === move.uci);
        if (played) after = { score: played.score, pv: played.pv.slice(1) };
        else {
          const res = await analyzePosition(move.fenAfter, 1, ctl.signal);
          if (!res || ctl.signal.aborted) return;
          after = res.lines[0] ? toLine(res.lines[0]) : null;
        }
        const analysis = classifyMove({
          ply,
          mover: move.mover,
          fenBefore: move.fenBefore,
          playedUci: move.uci,
          before: before.lines.map(toLine),
          after,
          isBook: false,
          opponentPrevDrop: null,
        });
        const explanation = explainMove({
          fenBefore: move.fenBefore,
          san: move.san,
          uci: move.uci,
          analysis,
          before: before.lines.map(toLine),
          after,
          popularity: popularityOf(replies, move.uci),
          bandLabel,
        });
        const bestUci = analysis.bestUci;
        const bestSan = bestUci ? uciToSan(move.fenBefore, bestUci) : null;
        if (!ctl.signal.aborted)
          setState({
            kind: 'ready',
            analysis,
            explanation,
            depth: before.depth,
            bestSan,
            before: before.lines,
          });
      } catch (e) {
        if (!ctl.signal.aborted)
          setState({ kind: 'error', message: e instanceof Error ? e.message : 'The engine could not run.' });
      }
    })();
    return () => ctl.abort();
    // `replies` only matters for the popularity sentence, so a change in what it holds re-runs the cheap part via popularityKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, popularityKey, bandLabel, ply]);

  return state;
}
