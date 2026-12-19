import type { ReactNode } from 'react';

/** Board on the left, ~400px tabbed panel on the right; stacked below 900px. */
export function Workspace({ board, panel }: { board: ReactNode; panel: ReactNode }) {
  return (
    <div className="mx-auto grid min-h-full w-full max-w-[1400px] grid-cols-1 gap-4 p-3 desk:h-[calc(100dvh-var(--strip-h,0px))] desk:grid-cols-[minmax(0,1fr)_400px] desk:p-4">
      <div className="flex min-w-0 items-start justify-center desk:items-center">{board}</div>
      <aside className="flex h-[440px] min-h-0 flex-col overflow-hidden rounded-card bg-panel shadow-card desk:h-full">
        {panel}
      </aside>
    </div>
  );
}
