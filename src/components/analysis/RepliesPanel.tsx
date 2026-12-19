import { Database, Info, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MoveText } from '@/components/board/MoveText';
import { Skeleton } from '@/components/ui/Skeleton';
import { getBand } from '@/lib/explorer';
import type { RepliesView } from '@/lib/explore/replies';
import { useSettings } from '@/stores/settingsStore';
import type { RepliesState } from './useReplies';
import { LEVEL_LABEL, topPunishable, type ReplyQuality } from '@/lib/explore/mistakes';
import { scoreText } from '@/lib/explore/explain';
import { Button } from '@/components/ui/Button';
import { Swords } from 'lucide-react';

/** A reply row: a button that plays the move when the board is free, otherwise just a row to read. */
function Row({ onClick, children, ...rest }: React.HTMLAttributes<HTMLElement> & { onClick?: () => void }) {
  return onClick ? (
    <button type="button" onClick={onClick} {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}>
      {children}
    </button>
  ) : (
    <div {...rest}>{children}</div>
  );
}

function ResultsBar({ r }: { r: { white: number; draws: number; black: number } }) {
  const n = r.white + r.draws + r.black;
  if (n === 0) return null;
  const pct = (v: number) => `${Math.round((v / n) * 100)}%`;
  return (
    <div
      className="flex h-1.5 overflow-hidden rounded-full"
      role="img"
      aria-label={`White won ${pct(r.white)}, drawn ${pct(r.draws)}, Black won ${pct(r.black)}`}
      title={`White ${pct(r.white)} · draw ${pct(r.draws)} · Black ${pct(r.black)}`}
    >
      <span className="bg-res-white" style={{ width: `${(r.white / n) * 100}%` }} />
      <span className="bg-res-draw" style={{ width: `${(r.draws / n) * 100}%` }} />
      <span className="bg-res-black" style={{ width: `${(r.black / n) * 100}%` }} />
    </div>
  );
}

/** How often real players choose each move from the current position, with a rating-range filter. */
export function RepliesPanel({
  state,
  turn,
  title,
  onPlay,
  onHover,
  quality,
  onSavePunishment,
}: {
  state: RepliesState;
  turn: 'white' | 'black';
  title: string;
  /** Plays the move on the board. Leave out where the board is not free to move (lessons, drills). */
  onPlay?: (uci: string) => void;
  onHover: (uci: string | null) => void;
  /** Stockfish's verdict on the popular replies, filled in as it is computed. */
  quality: Map<string, ReplyQuality>;
  onSavePunishment?: (q: ReplyQuality) => void;
}) {
  const bandId = useSettings((s) => s.explorerBand);
  const band = getBand(bandId);

  return (
    <section
      aria-label="What players choose"
      data-testid="replies"
      className="mx-3 mb-3 rounded-card bg-panel-2 p-3"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-wide text-muted">{title}</h2>
        <span className="text-xs text-muted" data-testid="replies-band">
          {band.label} ({band.range}) · change in Settings
        </span>
      </div>

      {state.kind === 'loading' && (
        <div className="flex flex-col gap-1.5" aria-busy="true" data-testid="replies-loading">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-9 rounded-control" />
          ))}
        </div>
      )}

      {state.kind === 'unavailable' && (
        <div
          role="status"
          data-testid="replies-unavailable"
          className="flex gap-2 rounded-control bg-warn/10 p-3 text-sm text-warn"
        >
          <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            <span className="block font-semibold">No move percentages right now</span>
            {state.message}
            {state.outcome === 'no-token' || state.outcome === 'unauthorized' ? (
              <>
                {' '}
                <Link to="/settings" className="font-semibold underline">
                  Open Settings
                </Link>
              </>
            ) : null}
          </span>
        </div>
      )}

      {state.kind === 'ready' && (
        <Ready
          view={state.view}
          note={state.note}
          bandLabel={`${band.label} (${band.range})`}
          turn={turn}
          onPlay={onPlay}
          onHover={onHover}
          quality={quality}
          onSavePunishment={onSavePunishment}
        />
      )}
    </section>
  );
}

function Ready({
  view,
  note,
  bandLabel,
  turn,
  onPlay,
  onHover,
  quality,
  onSavePunishment,
}: {
  view: RepliesView;
  note: string | null;
  bandLabel: string;
  turn: 'white' | 'black';
  onPlay?: (uci: string) => void;
  onHover: (uci: string | null) => void;
  quality: Map<string, ReplyQuality>;
  onSavePunishment?: (q: ReplyQuality) => void;
}) {
  const max = Math.max(...view.moves.map((m) => m.share), 0.0001);
  const punish = topPunishable([...quality.values()]);
  const other = turn === 'white' ? 'Black' : 'White';
  return (
    <>
      {note && (
        <p
          role="status"
          data-testid="replies-note"
          className="mb-2 flex gap-2 rounded-control bg-warn/10 p-2 text-xs text-warn"
        >
          <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          {note}
        </p>
      )}
      {punish && punish.punishSan && (
        <div
          data-testid="punish"
          className="mb-2 rounded-control border border-warn/40 bg-warn/10 p-3 text-sm"
        >
          <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-warn">
            <Swords size={13} aria-hidden="true" /> A common mistake you can punish
          </div>
          <p className="leading-relaxed">
            {punish.share < 0.005 ? 'Under 1%' : `${Math.round(punish.share * 100)}%`} of{' '}
            {turn === 'white' ? 'White' : 'Black'} players choose <b className="font-mono">{punish.san}</b>{' '}
            here. Stockfish rates it a {LEVEL_LABEL[punish.level!].toLowerCase()}: it costs about{' '}
            {Math.round(punish.drop)} points of winning chance. {other} should answer{' '}
            <b className="font-mono">{punish.punishSan}</b>
            {punish.punishScore ? ` (${scoreText(punish.punishScore)})` : ''}.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {onPlay && (
              <Button size="sm" onClick={() => onPlay(punish.uci)}>
                Play {punish.san}
              </Button>
            )}
            {onSavePunishment && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => onSavePunishment(punish)}
                data-testid="save-punishment"
              >
                Practice the punishment later
              </Button>
            )}
          </div>
        </div>
      )}
      {view.moves.length === 0 ? (
        <p className="py-2 text-sm text-muted" data-testid="replies-empty">
          No games in this database reached this position
          {view.source === 'lichess' ? ' at this rating range' : ''}, so there are no percentages to show.
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {view.moves.map((m) => (
            <li key={m.uci}>
              <Row
                onClick={onPlay ? () => onPlay(m.uci) : undefined}
                onMouseEnter={() => onHover(m.uci)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(m.uci)}
                onBlur={() => onHover(null)}
                data-testid="reply-row"
                data-san={m.san}
                className={`group relative block w-full overflow-hidden rounded-control bg-panel px-3 py-2 text-left transition ${onPlay ? 'hover:bg-raise' : ''}`}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 bg-accent/15"
                  style={{ width: `${Math.max(2, (m.share / max) * 100)}%` }}
                />
                <span className="relative flex items-center gap-2">
                  <span className="font-mono text-sm font-bold">
                    {turn === 'black' ? '…' : ''}
                    <MoveText san={m.san} color={turn} />
                  </span>
                  {m.opening && <span className="min-w-0 truncate text-xs text-muted">{m.opening.name}</span>}
                  {quality.get(m.uci)?.level && (
                    <span
                      data-testid="reply-level"
                      title={`Stockfish: costs about ${Math.round(quality.get(m.uci)!.drop)} points of winning chance`}
                      className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-bold uppercase ${quality.get(m.uci)!.level === 'inaccuracy' ? 'bg-warn/20 text-warn' : 'bg-danger/20 text-danger-text'}`}
                    >
                      {LEVEL_LABEL[quality.get(m.uci)!.level!]}
                    </span>
                  )}
                  <span className="ml-auto text-sm font-semibold tabular-nums" data-testid="reply-pct">
                    {m.share < 0.005 ? '<1' : Math.round(m.share * 100)}%
                  </span>
                </span>
                <span className="relative mt-1 flex items-center gap-2 text-xs text-muted">
                  <span className="tabular-nums">{m.games.toLocaleString()} games</span>
                  {m.averageRating !== null && <span>· avg rating {m.averageRating}</span>}
                </span>
                {m.results && (
                  <span className="relative mt-1 block">
                    <ResultsBar r={m.results} />
                  </span>
                )}
              </Row>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 flex items-start gap-1.5 text-xs text-muted" data-testid="replies-source">
        <Database size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
        {view.source === 'lichess' ? (
          <span>
            {view.total.toLocaleString()} real Lichess games reached this position · {bandLabel} · blitz,
            rapid and classical
            {view.fromCache && view.fetchedAt
              ? ` · saved on this device ${new Date(view.fetchedAt).toLocaleDateString()}`
              : ''}
          </span>
        ) : (
          <span>
            {view.total.toLocaleString()} games · bundled data: players rated 1000–1399 · blitz, rapid and
            classical
          </span>
        )}
      </p>
    </>
  );
}
