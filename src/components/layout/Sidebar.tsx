import { Castle, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { SECTIONS, sectionOf } from '@/lib/sections';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { useSettings } from '@/stores/settingsStore';
import { SettingsMenu } from './SettingsMenu';

function DueDot({ count, className = '' }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={`rounded-full bg-accent px-2 text-xs font-bold text-accent-ink ${className}`}
      aria-label={`${count} due`}
    >
      {count}
    </span>
  );
}

/** Three sections and one settings menu. On medium screens it is always the icon rail; the phone gets a tab bar. */
export function Sidebar({ dueCount = 0 }: { dueCount?: number }) {
  const wide = useMediaQuery('(min-width: 1200px)');
  const userCollapsed = useSettings((s) => s.sidebarCollapsed);
  const set = useSettings((s) => s.set);
  const collapsed = userCollapsed || !wide;
  const current = sectionOf(useLocation().pathname);

  return (
    <nav
      aria-label="Main"
      style={{ '--rail-w': collapsed ? '72px' : '232px' } as React.CSSProperties}
      className={`hidden shrink-0 flex-col bg-panel py-3 shadow-[2px_0_0_rgb(0_0_0/0.25)] transition-[width] desk:flex ${collapsed ? 'w-[72px]' : 'w-[232px]'}`}
    >
      <Link
        to="/learn"
        aria-label="Rookery home"
        className={`mb-5 flex items-center gap-2.5 px-5 pt-1 ${collapsed ? 'justify-center px-0' : ''}`}
      >
        <Castle size={32} className="text-accent" strokeWidth={2.2} />
        {!collapsed && <span className="font-display text-[26px] font-black tracking-tight">Rookery</span>}
      </Link>
      <ul className="flex flex-1 flex-col gap-1 px-2.5">
        {SECTIONS.map(({ id, to, label, hint, icon: Icon }) => {
          const active = current?.id === id;
          return (
            <li key={id}>
              <Link
                to={to}
                title={collapsed ? `${label}: ${hint}` : hint}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex items-center gap-3.5 rounded-control px-3.5 py-3 text-[17px] font-bold transition ${collapsed ? 'justify-center' : ''} ${
                  active ? 'bg-raise text-ink' : 'text-ink/70 hover:bg-raise/60 hover:text-ink'
                }`}
              >
                {active && (
                  <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-full bg-accent" />
                )}
                <Icon
                  size={24}
                  aria-hidden="true"
                  strokeWidth={2.1}
                  className={`shrink-0 transition ${active ? 'text-accent-text' : 'text-accent/90 group-hover:text-accent'}`}
                />
                {!collapsed && <span className="flex-1">{label}</span>}
                {!collapsed && id === 'drill' && <DueDot count={dueCount} />}
                {collapsed && id === 'drill' && dueCount > 0 && (
                  <span
                    className="absolute right-2 top-1.5 h-2.5 w-2.5 rounded-full bg-accent"
                    aria-label={`${dueCount} due`}
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mx-2.5 mb-1">
        <SettingsMenu variant="rail" collapsed={collapsed} />
      </div>
      {wide && (
        <button
          onClick={() => set('sidebarCollapsed', !collapsed)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="mx-2.5 flex items-center justify-center gap-2 rounded-control py-2 text-sm text-muted hover:bg-raise hover:text-ink"
        >
          {collapsed ? (
            <ChevronsRight size={18} />
          ) : (
            <>
              <ChevronsLeft size={18} /> Collapse
            </>
          )}
        </button>
      )}
    </nav>
  );
}

/** Phone: a bottom tab bar with the three sections and the settings menu. */
export function MobileNav({ dueCount = 0 }: { dueCount?: number }) {
  const current = sectionOf(useLocation().pathname);
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] desk:hidden"
    >
      {SECTIONS.map(({ id, to, label, icon: Icon }) => {
        const active = current?.id === id;
        return (
          <Link
            key={id}
            to={to}
            aria-current={active ? 'page' : undefined}
            className={`relative flex min-w-0 flex-1 flex-col items-center gap-0.5 px-0 py-2 text-xs font-semibold transition ${active ? 'text-accent-text' : 'text-muted'}`}
          >
            {active && (
              <span aria-hidden="true" className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-accent" />
            )}
            <Icon size={22} aria-hidden="true" />
            <span className="max-w-full truncate">{label}</span>
            {id === 'drill' && <DueDot count={dueCount} className="absolute right-4 top-1 px-1" />}
          </Link>
        );
      })}
      <SettingsMenu variant="tab" />
    </nav>
  );
}
