import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ToastHost } from '@/components/ui/Toast';
import { DueBadgeLoader } from './DueBadge';
import { MobileNav, Sidebar } from './Sidebar';

const TITLES: Record<string, string> = {
  '': 'Home',
  play: 'Play', learn: 'Learn', drill: 'Drill', openings: 'Openings', review: 'Review',
  explore: 'Explore', analysis: 'Analysis', progress: 'Progress', settings: 'Settings',
};

export function AppShell() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const [due, setDue] = useState(0);
  const [ready, setReady] = useState(false);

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
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:font-bold focus:text-accent-ink"
      >
        Skip to content
      </button>
      <Sidebar dueCount={due} />
      <main id="main" ref={main} tabIndex={-1} className="thin-scroll min-w-0 flex-1 overflow-y-auto pb-16 outline-none desk:pb-0">
        <Outlet />
      </main>
      <MobileNav dueCount={due} />
      <ToastHost />
      {ready && <DueBadgeLoader key={pathname} onCount={setDue} />}
    </div>
  );
}
