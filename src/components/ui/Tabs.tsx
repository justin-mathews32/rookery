import { useId, useState, type ReactNode } from 'react';

export interface TabDef {
  id: string;
  label: string;
  content: ReactNode;
}

export function Tabs({ tabs, initial, className = '' }: { tabs: TabDef[]; initial?: string; className?: string }) {
  const [active, setActive] = useState(initial ?? tabs[0]?.id);
  const uid = useId();
  const current = tabs.find((t) => t.id === active) ?? tabs[0];
  return (
    <div className={`flex min-h-0 flex-1 flex-col ${className}`}>
      <div role="tablist" className="flex shrink-0 border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`${uid}-tab-${t.id}`}
            aria-selected={t.id === current?.id}
            aria-controls={`${uid}-panel-${t.id}`}
            onClick={() => setActive(t.id)}
            className={`relative flex-1 px-3 py-3 text-sm font-semibold transition ${
              t.id === current?.id ? 'text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            {t.label}
            {t.id === current?.id && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded bg-accent" />}
          </button>
        ))}
      </div>
      {current && (
        <div
          role="tabpanel"
          id={`${uid}-panel-${current.id}`}
          aria-labelledby={`${uid}-tab-${current.id}`}
          className="thin-scroll min-h-0 flex-1 overflow-y-auto"
        >
          {current.content}
        </div>
      )}
    </div>
  );
}
