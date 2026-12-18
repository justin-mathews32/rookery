import {
  BookOpen, ChartNoAxesCombined, ChevronsLeft, ChevronsRight, ClipboardCheck, Compass, GraduationCap, House, Microscope, Settings, Swords, Target, Castle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Ellipsis } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { SoundToggle, ThemeToggle } from '@/components/ui/QuickToggles';
import { useSettings } from '@/stores/settingsStore';

export const NAV = [
  { to: '/', label: 'Home', icon: House },
  { to: '/play', label: 'Play', icon: Swords },
  { to: '/learn', label: 'Learn', icon: GraduationCap },
  { to: '/drill', label: 'Drill', icon: Target },
  { to: '/openings', label: 'Openings', icon: BookOpen },
  { to: '/review', label: 'Review', icon: ClipboardCheck },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/analysis', label: 'Analysis', icon: Microscope },
  { to: '/progress', label: 'Progress', icon: ChartNoAxesCombined },
  { to: '/settings', label: 'Settings', icon: Settings },
] as const;

export function Sidebar({ dueCount = 0 }: { dueCount?: number }) {
  const collapsed = useSettings((s) => s.sidebarCollapsed);
  const set = useSettings((s) => s.set);
  return (
    <nav
      aria-label="Main"
      className={`hidden shrink-0 flex-col bg-panel py-3 shadow-[2px_0_0_rgb(0_0_0/0.25)] transition-[width] desk:flex ${collapsed ? 'w-[72px]' : 'w-[232px]'}`}
    >
      <div className={`mb-5 flex items-center gap-2.5 px-5 pt-1 ${collapsed ? 'justify-center px-0' : ''}`}>
        <Castle size={32} className="text-accent" strokeWidth={2.2} />
        {!collapsed && <span className="font-display text-[26px] font-black tracking-tight">Rookery</span>}
      </div>
      <ul className="flex flex-1 flex-col gap-0.5 px-2.5">
        {NAV.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3.5 rounded-control px-3.5 py-3 text-[17px] font-bold transition ${collapsed ? 'justify-center' : ''} ${
                  isActive ? 'bg-raise text-ink' : 'text-ink/70 hover:bg-raise/60 hover:text-ink'
                }`
              }
            >
              <Icon size={24} aria-hidden="true" strokeWidth={2.1} className="shrink-0 text-accent/90 transition group-hover:text-accent" />
              {!collapsed && <span className="flex-1">{label}</span>}
              {!collapsed && label === 'Drill' && dueCount > 0 && (
                <span className="rounded-full bg-accent px-2 text-xs font-bold text-accent-ink">{dueCount}</span>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className={`mx-2.5 mb-1 flex gap-1 ${collapsed ? 'flex-col items-center' : 'items-center'}`}>
        <ThemeToggle />
        <SoundToggle />
      </div>
      <button
        onClick={() => set('sidebarCollapsed', !collapsed)}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="mx-2.5 flex items-center justify-center gap-2 rounded-control py-2 text-sm text-muted hover:bg-raise hover:text-ink"
      >
        {collapsed ? <ChevronsRight size={18} /> : <><ChevronsLeft size={18} /> Collapse</>}
      </button>
    </nav>
  );
}

const MOBILE_PRIMARY = ['/', '/learn', '/drill', '/explore', '/play'];

/** Five main sections plus a "More" menu for the rest, so every label stays readable on a phone. */
export function MobileNav({ dueCount = 0 }: { dueCount?: number }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const ref = useRef<HTMLElement>(null);
  useEffect(() => setOpen(false), [pathname]); // eslint-disable-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const primary = NAV.filter((n) => MOBILE_PRIMARY.includes(n.to));
  const more = NAV.filter((n) => !MOBILE_PRIMARY.includes(n.to));
  const moreActive = more.some((n) => pathname.startsWith(n.to));
  const itemClass = (active: boolean) =>
    `relative flex min-w-0 flex-1 flex-col items-center gap-0.5 px-0 py-2 text-xs font-semibold transition ${active ? 'text-accent-text' : 'text-muted'}`;

  return (
    <nav ref={ref} aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] desk:hidden">
      {primary.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => itemClass(isActive)}>
          <Icon size={22} aria-hidden="true" />
          <span className="max-w-full truncate">{label}</span>
          {label === 'Drill' && dueCount > 0 && (
            <span className="absolute right-3 top-1 rounded-full bg-accent px-1 text-xs font-bold text-accent-ink" aria-label={`${dueCount} due`}>
              {dueCount}
            </span>
          )}
        </NavLink>
      ))}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="true" className={itemClass(moreActive || open)}>
        <Ellipsis size={22} aria-hidden="true" />
        <span>More</span>
      </button>
      {open && (
        <ul className="pop-in absolute bottom-full right-2 mb-2 w-48 overflow-hidden rounded-card border border-line bg-panel p-1 shadow-raised" data-testid="more-menu">
          {more.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-control px-3 py-3 text-sm font-semibold ${isActive ? 'bg-raise text-ink' : 'text-ink/80 hover:bg-raise/60'}`
                }
              >
                <Icon size={20} aria-hidden="true" className="text-accent-text" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}
