import { Settings as SettingsIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Segmented } from '@/components/ui/Segmented';
import { SoundToggle, ThemeToggle } from '@/components/ui/QuickToggles';
import { LOOKS, type ModePref } from '@/lib/look';
import { RATING_BANDS } from '@/lib/explorer';
import { BOARD_THEMES, PIECE_SETS, pieceUrl, type BoardThemeId } from '@/lib/themes';
import { useSettings } from '@/stores/settingsStore';

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-line py-3 first:pt-0 last:border-0 last:pb-0">
      <div className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">{title}</div>
      {children}
    </div>
  );
}

/**
 * The one place for the secondary choices: look, light/dark, board colors, pieces, sound and the rating range for
 * move percentages. Everything else is on the full Settings page, one link away.
 */
export function SettingsMenu({
  variant,
  collapsed = false,
  className = '',
}: {
  /** `rail`: the sidebar item (opens beside it). `tab`: the last item of the phone tab bar (opens above it). */
  variant: 'rail' | 'tab';
  collapsed?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const root = useRef<HTMLDivElement>(null);
  const s = useSettings();

  useEffect(() => setOpen(false), [pathname]); // eslint-disable-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const boardChoices: { id: BoardThemeId; label: string; light: string; dark: string }[] = [
    { id: 'auto', label: 'Match the look', light: 'var(--color-raise-2)', dark: 'var(--color-accent)' },
    ...BOARD_THEMES.map((t) => ({ id: t.id as BoardThemeId, label: t.label, light: t.light, dark: t.dark })),
  ];

  const trigger =
    variant === 'rail'
      ? `flex w-full items-center gap-3 rounded-control px-3.5 py-2.5 text-[15px] font-bold transition ${collapsed ? 'justify-center' : ''} ${open ? 'bg-raise text-ink' : 'text-ink/70 hover:bg-raise/60 hover:text-ink'}`
      : `relative flex min-w-0 flex-1 flex-col items-center gap-0.5 px-0 py-2 text-xs font-semibold transition ${open ? 'text-accent-text' : 'text-muted'}`;
  const panel =
    variant === 'rail'
      ? 'fixed bottom-3 left-[calc(var(--rail-w,232px)+8px)] z-50 max-h-[calc(100dvh-1.5rem)] w-[340px]'
      : 'fixed inset-x-2 bottom-[calc(64px+env(safe-area-inset-bottom))] z-50 max-h-[72dvh]';

  return (
    <div ref={root} className={variant === 'tab' ? `flex min-w-0 flex-1 ${className}` : className}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="dialog"
        data-testid="settings-menu-button"
        title={collapsed ? 'Settings' : undefined}
        className={trigger}
      >
        <SettingsIcon
          size={22}
          aria-hidden="true"
          className={variant === 'rail' ? 'shrink-0 text-accent/90' : ''}
        />
        {!collapsed && <span className={variant === 'rail' ? 'flex-1 text-left' : ''}>Settings</span>}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Quick settings"
          data-testid="settings-menu"
          className={`pop-in thin-scroll overflow-y-auto rounded-card border border-line bg-panel p-4 shadow-raised ${panel}`}
        >
          <Row title="Quick toggles">
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <SoundToggle />
              <Link
                to="/settings"
                className="ml-auto rounded-control px-3 py-2 text-sm font-bold text-accent-text hover:bg-raise"
                data-testid="all-settings"
              >
                All settings
              </Link>
            </div>
          </Row>

          <Row title="Look">
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Look">
              {LOOKS.map((l) => (
                <button
                  key={l.id}
                  role="radio"
                  aria-checked={s.look === l.id}
                  onClick={() => s.set('look', l.id)}
                  className={`rounded-control border-2 px-3 py-1.5 text-sm font-bold ${s.look === l.id ? 'border-accent bg-raise' : 'border-line hover:bg-raise/60'}`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </Row>

          <Row title="Mode">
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
          </Row>

          <Row title="Board colors">
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Board colors">
              {boardChoices.map((t) => (
                <button
                  key={t.id}
                  role="radio"
                  aria-checked={s.boardTheme === t.id}
                  aria-label={t.label}
                  title={t.label}
                  onClick={() => s.set('boardTheme', t.id)}
                  className={`flex h-9 w-9 items-center justify-center overflow-hidden rounded-control border-2 text-xs font-extrabold text-ink ${s.boardTheme === t.id ? 'border-accent' : 'border-transparent'}`}
                  style={{ background: `linear-gradient(135deg, ${t.light} 50%, ${t.dark} 50%)` }}
                >
                  {t.id === 'auto' ? 'A' : ''}
                </button>
              ))}
            </div>
          </Row>

          <Row title="Piece set">
            <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Piece set">
              {PIECE_SETS.map((p) => (
                <button
                  key={p.id}
                  role="radio"
                  aria-checked={s.pieceSet === p.id}
                  aria-label={p.label}
                  title={`${p.label} — ${p.credit}`}
                  onClick={() => s.set('pieceSet', p.id)}
                  className={`h-10 rounded-control border-2 bg-raise bg-contain bg-center bg-no-repeat ${s.pieceSet === p.id ? 'border-accent' : 'border-transparent'}`}
                  style={{ backgroundImage: `url(${pieceUrl(p.id, 'wN')})` }}
                />
              ))}
            </div>
          </Row>

          <Row title="Rating range for move percentages">
            <select
              aria-label="Rating range"
              value={s.explorerBand}
              onChange={(e) => s.set('explorerBand', e.target.value)}
              className="w-full rounded-control border border-line bg-panel-2 px-3 py-2 text-sm"
            >
              {RATING_BANDS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label} ({b.range})
                </option>
              ))}
            </select>
          </Row>
        </div>
      )}
    </div>
  );
}
