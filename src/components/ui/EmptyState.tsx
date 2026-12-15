import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <div className="rounded-full bg-raise p-4 text-muted">
        <Icon size={28} />
      </div>
      <h2 className="text-lg font-bold">{title}</h2>
      {children && <div className="max-w-sm text-sm text-muted">{children}</div>}
    </div>
  );
}
