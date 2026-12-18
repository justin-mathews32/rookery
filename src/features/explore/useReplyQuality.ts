import { Chess } from 'chess.js';
import { useEffect, useState } from 'react';
import { analyzePosition, QUICK_LIMIT } from '@/engine/exploreEngine';
import { uciToSan } from '@/lib/explore/explain';
import { mistakeLevel, repliesToJudge, winForMover, type ReplyQuality } from '@/lib/explore/mistakes';
import type { ReplyMove } from '@/lib/explore/replies';
import type { PositionAnalysis } from './usePositionAnalysis';

/**
 * Judges the popular replies from this position with Stockfish: how much each costs the side playing it, and
 * what the other side should answer. Needs the engine's own analysis of the position (for the best move's
 * score); replies it lists are read from it, the others get a short search of their own. Fills in as it goes.
 */
export function useReplyQuality(
  fen: string,
  moves: readonly ReplyMove[] | null,
  analysis: PositionAnalysis,
): Map<string, ReplyQuality> {
  const [done, setDone] = useState<{ key: string; list: ReplyQuality[] }>({ key: '', list: [] });
  const judged = moves ? repliesToJudge(moves) : [];
  const key = `${fen}|${judged.map((m) => m.uci).join(',')}|${analysis.kind === 'ready' ? analysis.depth : analysis.kind}`;

  useEffect(() => {
    if (analysis.kind !== 'ready' || analysis.over || judged.length === 0) return;
    const best = analysis.lines[0];
    if (!best) return;
    const mover: 'white' | 'black' = fen.split(' ')[1] === 'b' ? 'black' : 'white';
    const bestWin = winForMover(best.score, mover);
    const ctl = new AbortController();
    (async () => {
      const out: ReplyQuality[] = [];
      for (const m of judged) {
        let child: string;
        try {
          const c = new Chess(fen);
          c.move({ from: m.uci.slice(0, 2), to: m.uci.slice(2, 4), promotion: m.uci[4] });
          child = c.fen();
        } catch {
          continue;
        }
        const own = analysis.lines.find((l) => l.pv[0] === m.uci);
        const after = await analyzePosition(child, 1, ctl.signal, QUICK_LIMIT);
        if (!after || ctl.signal.aborted) return;
        const afterBest = after.lines[0];
        // A listed reply keeps the same-depth score; otherwise use the position after it.
        const score = own?.score ?? afterBest?.score;
        if (!score) continue;
        const drop = Math.max(0, bestWin - winForMover(score, mover));
        const punishUci = afterBest?.pv[0] ?? null;
        out.push({
          uci: m.uci,
          san: m.san,
          share: m.share,
          drop,
          level: mistakeLevel(drop),
          punishUci,
          punishSan: punishUci ? uciToSan(child, punishUci) : null,
          punishScore: afterBest?.score ?? null,
        });
        if (!ctl.signal.aborted) setDone({ key, list: [...out] });
      }
    })().catch(() => undefined);
    return () => ctl.abort();
    // `judged` is derived from `moves`; the key captures what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return new Map((done.key === key ? done.list : []).map((q) => [q.uci, q]));
}
