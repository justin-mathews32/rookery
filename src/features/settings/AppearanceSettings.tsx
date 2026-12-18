import { Check } from 'lucide-react';
import { useMemo } from 'react';
import { Board } from '@/components/board/Board';
import type { Mark } from '@/components/board/ArrowLayer';
import { Segmented } from '@/components/ui/Segmented';
import { Toggle } from '@/components/ui/Toggle';
import { LOOKS, getLook, type Mode, type ModePref } from '@/lib/look';
import {
  BOARD_THEMES,
  LOOK_BOARD,
  PIECE_SETS,
  getBoardTheme,
  pieceUrl,
  type BoardThemeId,
} from '@/lib/themes';
import { useSettings } from '@/stores/settingsStore';
import { useResolvedMode } from '@/stores/useApplyTheme';
import type { Square } from 'chess.js';

const PREVIEW_FEN = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 6 5';
// Sample annotations: your arrow and square, an engine arrow, a hint arrow.
const PREVIEW_MARKS: Mark[] = [
  { from: 'd2', to: 'd4', color: 'orange' },
  { from: 'f7', color: 'red' },
  { from: 'f3', to: 'g5', color: 'blue' },
  { from: 'c4', to: 'f7', color: 'green' },
];
const PREVIEW_DESTS = new Map<Square, Square[]>([['c3', ['b5', 'd5', 'a4', 'e2', 'b1', 'd1']]]);

function Block({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-line py-5 first:pt-0 last:border-0 last:pb-0">
      <div className="mb-3">
        <h3 className="text-base font-bold">{title}</h3>
        {hint && <p className="text-sm text-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

/** Look, mode, board colors, pieces: the choices that change how the site looks, with a live board beside them. */
export function AppearanceSettings() {
  const s = useSettings();
  const mode = useResolvedMode();
  const look = getLook(s.look);
  const board = s.boardTheme === 'auto' ? getBoardTheme(LOOK_BOARD[s.look]) : getBoardTheme(s.boardTheme);
  const pieceLabel = PIECE_SETS.find((p) => p.id === s.pieceSet)?.label ?? '';
  const preview = useMemo(
    () => (
      <Board
        fen={PREVIEW_FEN}
        orientation="white"
        turn="white"
        movable="white"
        dests={PREVIEW_DESTS}
        selected="c3"
        lastMove={['b1', 'c3']}
        marks={PREVIEW_MARKS}
        onMove={() => false}
      />
    ),
    [],
  );

  const swatch = (id: string, m: Mode) => LOOKS.find((l) => l.id === id)!.swatch[m];
  const boardChoices: { id: BoardThemeId; label: string; light: string; dark: string }[] = [
    { id: 'auto', label: 'Match the look', light: board.light, dark: board.dark },
    ...BOARD_THEMES.map((t) => ({ id: t.id as BoardThemeId, label: t.label, light: t.light, dark: t.dark })),
  ];

  return (
    <section
      aria-label="Appearance"
      data-testid="appearance"
      className="grid gap-6 desk:grid-cols-[minmax(0,1fr)_minmax(300px,380px)]"
    >
      <div className="rounded-card bg-panel p-5 shadow-card desk:p-6">
        <h2 className="mb-4 text-xl font-extrabold">Appearance</h2>

        <Block title="Look" hint="The overall style: colors, type and board.">
          <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Look">
            {LOOKS.map((l) => {
              const c = swatch(l.id, mode);
              const on = s.look === l.id;
              return (
                <button
                  key={l.id}
                  role="radio"
                  aria-checked={on}
                  aria-label={l.label}
                  onClick={() => s.set('look', l.id)}
                  data-testid={`look-${l.id}`}
                  className={`group relative overflow-hidden rounded-card border-2 p-0 text-left transition ${on ? 'border-accent' : 'border-line hover:border-muted'}`}
                >
                  <span className="block h-16 p-2" style={{ background: c.bg }} aria-hidden="true">
                    <span
                      className="flex h-full flex-col justify-between rounded-chip p-1.5"
                      style={{ background: c.panel }}
                    >
                      <span
                        className="block h-1.5 w-2/3 rounded-full"
                        style={{ background: c.ink, opacity: 0.8 }}
                      />
                      <span className="block h-2.5 w-1/2 rounded-full" style={{ background: c.accent }} />
                    </span>
                  </span>
                  <span className="block px-3 pb-3 pt-2">
                    <span className="flex items-center gap-1.5 text-sm font-bold">
                      {l.label}
                      {on && <Check size={14} className="text-accent-text" aria-hidden="true" />}
                    </span>
                    <span className="block text-xs text-muted">{l.tagline}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Block>

        <Block title="Mode" hint="Light, dark, or follow your device.">
          <Segmented<ModePref>
            label="Mode"
            value={s.mode}
            onChange={(v) => s.set('mode', v)}
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
              { value: 'system', label: 'Device' },
            ]}
          />
        </Block>

        <Block title="Board colors" hint="Match the look, or pick fixed colors.">
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Board theme">
            {boardChoices.map((t) => (
              <button
                key={t.id}
                role="radio"
                aria-checked={s.boardTheme === t.id}
                aria-label={t.label}
                title={t.label}
                onClick={() => s.set('boardTheme', t.id)}
                className={`relative h-11 w-11 overflow-hidden rounded-control border-2 ${s.boardTheme === t.id ? 'border-accent' : 'border-transparent'}`}
                style={{ background: `linear-gradient(135deg, ${t.light} 50%, ${t.dark} 50%)` }}
              >
                {t.id === 'auto' && (
                  <span
                    className="absolute inset-0 flex items-center justify-center text-xs font-extrabold"
                    style={{ color: board.coordOnLight }}
                    aria-hidden="true"
                  >
                    Auto
                  </span>
                )}
              </button>
            ))}
          </div>
        </Block>

        <Block title="Piece set" hint="All sets are openly licensed; credits are at the bottom of this page.">
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Piece set">
            {PIECE_SETS.map((p) => (
              <button
                key={p.id}
                role="radio"
                aria-checked={s.pieceSet === p.id}
                aria-label={p.label}
                title={`${p.label} — ${p.credit}`}
                onClick={() => s.set('pieceSet', p.id)}
                className={`h-14 w-14 rounded-control border-2 bg-raise bg-contain bg-center bg-no-repeat ${s.pieceSet === p.id ? 'border-accent' : 'border-transparent'}`}
                style={{ backgroundImage: `url(${pieceUrl(p.id, 'wN')})` }}
              />
            ))}
          </div>
        </Block>

        <Block title="Board details">
          <div className="flex flex-col gap-3">
            <label className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold">Coordinates (a–h, 1–8)</span>
              <Toggle
                label="Show coordinates"
                checked={s.showCoordinates}
                onChange={(v) => s.set('showCoordinates', v)}
              />
            </label>
            <label className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold">
                Piece pictures in moves
                <span className="block text-xs font-normal text-muted">
                  A small knight or bishop instead of the letter N or B.
                </span>
              </span>
              <Toggle label="Figurine notation" checked={s.figurine} onChange={(v) => s.set('figurine', v)} />
            </label>
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold">Piece animation</span>
              <Segmented
                label="Animation speed"
                value={s.animationMs}
                onChange={(v) => s.set('animationMs', v)}
                options={[
                  { value: 0, label: 'Off' },
                  { value: 100, label: 'Fast' },
                  { value: 180, label: 'Normal' },
                  { value: 320, label: 'Slow' },
                ]}
              />
            </div>
          </div>
        </Block>
      </div>

      <aside
        className="h-fit rounded-card bg-panel p-4 shadow-card desk:sticky desk:top-6"
        aria-label="Preview"
        data-testid="preview"
      >
        <h2 className="mb-3 flex items-baseline justify-between text-base font-bold">
          Preview
          <span className="text-xs font-normal text-muted">live: try dragging a piece</span>
        </h2>
        {preview}
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm" data-testid="preview-caption">
          <dt className="text-muted">Look</dt>
          <dd className="font-semibold">
            {look.label} · {mode === 'dark' ? 'Dark' : 'Light'}
          </dd>
          <dt className="text-muted">Board</dt>
          <dd className="font-semibold">
            {s.boardTheme === 'auto' ? `Match the look (${board.label})` : board.label}
          </dd>
          <dt className="text-muted">Pieces</dt>
          <dd className="font-semibold">{pieceLabel}</dd>
        </dl>
        <ul
          className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-line pt-3 text-xs text-muted"
          aria-label="Annotation colors"
        >
          <li className="flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full" style={{ background: 'var(--ann-orange)' }} /> your arrows
          </li>
          <li className="flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full" style={{ background: 'var(--ann-red)' }} /> your squares
          </li>
          <li className="flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full" style={{ background: 'var(--ann-blue)' }} /> engine
          </li>
          <li className="flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full" style={{ background: 'var(--ann-green)' }} /> hints
          </li>
        </ul>
      </aside>
    </section>
  );
}
