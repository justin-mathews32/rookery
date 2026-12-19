import { NavLink, useLocation } from 'react-router-dom';
import { activeTab, sectionOf } from '@/lib/sections';

/** The tabs of the section you are in: each one is a screen that used to have its own sidebar item. */
export function SectionTabs() {
  const { pathname } = useLocation();
  const section = sectionOf(pathname);
  if (!section) return null;
  const current = activeTab(section, pathname);
  return (
    <nav
      aria-label={`${section.label} sections`}
      data-testid="section-tabs"
      className="sticky top-0 z-30 flex h-11 items-end gap-1 overflow-x-auto border-b border-line bg-bg px-3 desk:px-5"
    >
      {section.tabs.map((t) => {
        const on = current?.to === t.to;
        return (
          <NavLink
            key={t.to}
            to={t.to}
            aria-current={on ? 'page' : undefined}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-bold transition ${on ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'}`}
          >
            {t.label}
          </NavLink>
        );
      })}
    </nav>
  );
}
