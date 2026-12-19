import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ToastHost } from '@/components/ui/Toast';
import { Castle } from 'lucide-react';
import { sectionOf } from '@/lib/sections';
import { SectionTabs } from './SectionTabs';
import { DueBadgeLoader } from './DueBadge';
import { MobileNav, Sidebar } from './Sidebar';

const TITLES: Record<string, string> = {
  '': 'Home',
  play: 'Play',
  learn: 'Learn',
  drill: 'Drill',
  openings: 'Openings',
  review: 'Review',
  explore: 'Explore',
  analysis: 'Analysis',
  progress: 'Progress',
  settings: 'Settings',
};

export function AppShell() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const [due, setDue] = useState(0);
  const [ready, setReady] = useState(false);
  const hasTabs = sectionOf(pathname) !== null;

  // Count due drills a moment after first paint, so loading the repertoire never delays the first screen.
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 1200);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const section = pathname.split('/')[1] ?? '';
    document.title = `${TITLES[section] ?? 'Rookery'} · Rookery`;
  }, [pathname]);

  return (
    <div className="flex h-dvh overflow-hidden">
      <button
        onClick={() => main.current?.focus()}
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-control focus:bg-accent focus:px-4 focus:py-2 focus:font-bold focus:text-accent-ink"
      >
        Skip to content
      </button>
      <Sidebar dueCount={due} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 items-center gap-2 border-b border-line bg-panel px-4 py-2 desk:hidden">
          <Castle size={24} className="text-accent-text" aria-hidden="true" />
          <span className="font-display text-lg font-extrabold tracking-tight">Rookery</span>
        </header>
        <main
          id="main"
          ref={main}
          tabIndex={-1}
          className="thin-scroll min-w-0 flex-1 overflow-y-auto pb-20 outline-none desk:pb-0"
        >
          <SectionTabs />
          <div
            key={pathname}
            className="fade-in min-h-full"
            style={hasTabs ? ({ '--strip-h': '44px' } as React.CSSProperties) : undefined}
          >
            <Outlet />
          </div>
        </main>
      </div>
      <MobileNav dueCount={due} />
      <ToastHost />
      {ready && <DueBadgeLoader key={pathname} onCount={setDue} />}
    </div>
  );
}
