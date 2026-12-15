import {
  BookOpen, ChartNoAxesCombined, ChevronsLeft, ChevronsRight, ClipboardCheck, GraduationCap, Microscope, Settings, Swords, Target, Castle,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useSettings } from '@/stores/settingsStore';

export const NAV = [
  { to: '/play', label: 'Play', icon: Swords },
  { to: '/learn', label: 'Learn', icon: GraduationCap },
  { to: '/drill', label: 'Drill', icon: Target },
  { to: '/openings', label: 'Openings', icon: BookOpen },
  { to: '/review', label: 'Review', icon: ClipboardCheck },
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
      className={`hidden shrink-0 flex-col bg-panel py-3 shadow-card transition-[width] desk:flex ${collapsed ? 'w-[68px]' : 'w-[212px]'}`}
    >
      <div className={`mb-4 flex items-center gap-2 px-4 ${collapsed ? 'justify-center px-0' : ''}`}>
        <Castle size={28} className="text-accent" />
        {!collapsed && <span className="text-xl font-extrabold tracking-tight">Rookery</span>}
      </div>
      <ul className="flex flex-1 flex-col gap-1 px-2">
        {NAV.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-semibold transition ${collapsed ? 'justify-center' : ''} ${
                  isActive ? 'bg-raise text-ink' : 'text-muted hover:bg-panel-2 hover:text-ink'
                }`
              }
            >
              <Icon size={22} aria-hidden="true" />
              {!collapsed && <span className="flex-1">{label}</span>}
              {!collapsed && label === 'Drill' && dueCount > 0 && (
                <span className="rounded-full bg-accent px-2 text-xs font-bold text-accent-ink">{dueCount}</span>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
      <button
        onClick={() => set('sidebarCollapsed', !collapsed)}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="mx-2 flex items-center justify-center gap-2 rounded-lg py-2 text-sm text-muted hover:bg-panel-2 hover:text-ink"
      >
        {collapsed ? <ChevronsRight size={18} /> : <><ChevronsLeft size={18} /> Collapse</>}
      </button>
    </nav>
  );
}

export function MobileNav({ dueCount = 0 }: { dueCount?: number }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-panel desk:hidden">
      {NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `relative flex min-w-0 flex-1 flex-col items-center gap-0.5 px-0.5 py-2 text-[10px] font-semibold ${isActive ? 'text-accent' : 'text-muted'}`
          }
        >
          <Icon size={19} aria-hidden="true" />
          <span className="max-w-full truncate">{label}</span>
          {label === 'Drill' && dueCount > 0 && (
            <span className="absolute right-1.5 top-1 rounded-full bg-accent px-1 text-[9px] font-bold text-accent-ink" aria-label={`${dueCount} due`}>
              {dueCount}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
