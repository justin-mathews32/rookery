import { useEffect, useMemo, useState } from 'react';
import { epdOfFen, loadCatalog, type Catalog } from '@/lib/catalog';
import { getBand } from '@/lib/explorer';
import { recommend, type Recommendation } from '@/lib/explore/recommend';
import type { ReplyQuality } from '@/lib/explore/mistakes';
import type { ReplyMove } from '@/lib/explore/replies';
import { positionStatus, type DatabaseState, type PositionStatus } from '@/lib/explore/status';
import { useSettings } from '@/stores/settingsStore';
import { useMoveCheck, type MoveCheckState, type MoveToCheck } from './useMoveCheck';
import { usePlayedMoveScore, usePositionAnalysis, type PositionAnalysis } from './usePositionAnalysis';
import { useReplies, type RepliesState } from './useReplies';
import { useReplyQuality } from './useReplyQuality';

export interface AnalysisInput {
  /** The position being shown. */
  fen: string;
  /** The move that led here (with the position before it), or null at the start of a line. */
  last: { fenBefore: string; san: string; uci: string; color: 'w' | 'b' } | null;
  /** Half-moves played to reach this position (for the move number). */
  ply: number;
  /**
   * Whether the position is a named opening position. Lessons and drills pass true; leave it out to look it up
   * in the opening catalog.
   */
  named?: boolean;
}

export interface AnalysisData {
  fen: string;
  turn: 'white' | 'black';
  /** What real players choose here. */
  replies: RepliesState;
  /** The same for the position before the last move (the move check compares against it). */
  toCheck: MoveToCheck | null;
  check: MoveCheckState;
  /** Stockfish's top moves here (worker, capped depth and time). */
  analysis: PositionAnalysis;
  status: PositionStatus;
  popularMoves: ReplyMove[] | null;
  rec: Recommendation | null;
  /** Stockfish's verdict on the popular replies. */
  quality: Map<string, ReplyQuality>;
  bandLabel: string;
  /** Evaluation for the eval bar, from White's point of view; null until the engine has answered. */
  eval: { cp: number | null; mate: number | null } | null;
}

/**
 * Everything the analysis panel shows for a position, computed in one place so Learn, Drill and Analyze all show
 * the same thing: the engine's evaluation, how good the last move was, how often real players choose each reply,
 * and a recommended move. It only changes what is displayed; the engine and the Lichess client behave as before.
 */
export function useAnalysisData({ fen, last, ply, named }: AnalysisInput): AnalysisData {
  const bandId = useSettings((s) => s.explorerBand);
  const band = getBand(bandId);
  const bandLabel = `${band.label} (${band.range})`;
  const turn: 'white' | 'black' = fen.split(' ')[1] === 'b' ? 'black' : 'white';

  const catalogNamed = useCatalogNamed(fen, named === undefined);
  const inTheory = named ?? catalogNamed;

  const replies = useReplies(fen, bandId);
  const parentFen = last ? last.fenBefore : fen;
  const parentReplies = useReplies(parentFen, bandId);
  const toCheck = useMemo<MoveToCheck | null>(
    () =>
      last
        ? {
            fenBefore: last.fenBefore,
            fenAfter: fen,
            san: last.san,
            uci: last.uci,
            mover: last.color === 'w' ? 'white' : 'black',
          }
        : null,
    [last, fen],
  );
  const check = useMoveCheck(toCheck, parentReplies, bandLabel, ply);

  const analysis = usePositionAnalysis(fen);
  const db: DatabaseState =
    replies.kind === 'loading'
      ? { state: 'loading' }
      : replies.kind === 'ready'
        ? { state: 'ok', total: replies.view.total, source: replies.view.source }
        : { state: 'unavailable' };
  const status = positionStatus(inTheory, db);
  const popularMoves = replies.kind === 'ready' ? replies.view.moves : null;
  const popularUci = popularMoves?.[0]?.uci ?? null;
  const lines = useMemo(() => (analysis.kind === 'ready' ? analysis.lines : []), [analysis]);
  const popularNeedsEval =
    analysis.kind === 'ready' && !!popularUci && !lines.some((l) => l.pv[0] === popularUci);
  const popularEval = usePlayedMoveScore(fen, popularUci, popularNeedsEval);
  const rec = useMemo(
    () =>
      analysis.kind === 'ready' && !analysis.over ? recommend(fen, lines, popularMoves, popularEval) : null,
    [analysis, lines, popularMoves, popularEval, fen],
  );
  const quality = useReplyQuality(fen, popularMoves, analysis);

  const top = analysis.kind === 'ready' ? analysis.lines[0] : undefined;
  const evaluation = top
    ? {
        cp: top.score.kind === 'cp' ? top.score.value : null,
        mate: top.score.kind === 'mate' ? top.score.value : null,
      }
    : null;

  return {
    fen,
    turn,
    replies,
    toCheck,
    check,
    analysis,
    status,
    popularMoves,
    rec,
    quality,
    bandLabel,
    eval: evaluation,
  };
}

function useCatalogNamed(fen: string, enabled: boolean): boolean {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    loadCatalog()
      .then((c) => alive && setCatalog(c))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [enabled]);
  return enabled && catalog ? catalog.byEpd.has(epdOfFen(fen)) : false;
}
