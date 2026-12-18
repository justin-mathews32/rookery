import type { LucideIcon } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';

export function ComingSoon({ title, icon, phase, children }: { title: string; icon: LucideIcon; phase: number; children?: string }) {
  return (
    <div className="mx-auto max-w-2xl p-6">
      <h1 className="mb-2 text-2xl font-extrabold">{title}</h1>
      <div className="rounded-card bg-panel shadow-card">
        <EmptyState icon={icon} title="Coming soon">
          {children ?? `This mode is built in phase ${phase} of the plan.`}
        </EmptyState>
      </div>
    </div>
  );
}
