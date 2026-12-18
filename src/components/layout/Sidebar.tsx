import {
  BookOpen, ChartNoAxesCombined, ChevronsLeft, ChevronsRight, ClipboardCheck, Compass, GraduationCap, House, Microscope, Settings, Swords, Target, Castle,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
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
        {!collapsed && <span className="text-[26px] font-black tracking-tight">Rookery</span>}
      </div>
      <ul className="flex flex-1 flex-col gap-0.5 px-2.5">
        {NAV.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3.5 rounded-lg px-3.5 py-3 text-[17px] font-bold transition ${collapsed ? 'justify-center' : ''} ${
                  isActive ? 'bg-[#3d3a37] text-ink' : 'text-ink/70 hover:bg-[#33302d] hover:text-ink'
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
    <nav aria-label="Main" className="thin-scroll fixed inset-x-0 bottom-0 z-40 flex overflow-x-auto border-t border-line bg-panel desk:hidden">
      {NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            `relative flex min-w-[58px] flex-1 flex-col items-center gap-0.5 px-0 py-2 text-[10px] font-semibold ${isActive ? 'text-accent' : 'text-muted'}`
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
