import { Outlet } from 'react-router-dom';
import { ToastHost } from '@/components/ui/Toast';
import { MobileNav, Sidebar } from './Sidebar';

export function AppShell() {
  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar />
      <main className="thin-scroll min-w-0 flex-1 overflow-y-auto pb-16 desk:pb-0">
        <Outlet />
      </main>
      <MobileNav />
      <ToastHost />
    </div>
  );
}
