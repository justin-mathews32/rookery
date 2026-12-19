import { useId, useState, type ReactNode } from 'react';
import { AnalysisPanel, type AnalysisPanelProps } from './AnalysisPanel';
import { useAnalysisData, type AnalysisInput } from './useAnalysisData';

type TabProps = AnalysisInput & Omit<AnalysisPanelProps, 'data' | 'ply'> & { scroll?: boolean };

/**
 * The analysis panel with its own data, for screens that show it in a tab. It only exists while the tab is open,
 * so the engine and the explorer are not asked anything while you are looking at something else.
 */
export function AnalysisTab(props: TabProps) {
  const { fen, last, ply, named, scroll = true, ...view } = props;
  const data = useAnalysisData({ fen, last, ply, named });
  return (
    <div className={scroll ? 'thin-scroll min-h-0 flex-1 overflow-y-auto pb-3' : 'pb-3'}>
      <AnalysisPanel data={data} ply={ply} {...view} />
    </div>
  );
}

/**
 * Adds the shared "Analysis" tab next to a screen's own panel (a lesson, a drill). The screen's content stays
 * mounted underneath, so nothing it keeps (scroll position, an open hint) is lost when you switch back.
 */
export function PanelTabs({
  mainLabel,
  main,
  analysis,
}: {
  mainLabel: string;
  main: ReactNode;
  analysis: ReactNode;
}) {
  const [tab, setTab] = useState<'main' | 'analysis'>('main');
  const uid = useId();
  const tabs = [
    { id: 'main' as const, label: mainLabel },
    { id: 'analysis' as const, label: 'Analysis' },
  ];
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div role="tablist" aria-label="Panel" className="flex shrink-0 border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`${uid}-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`${uid}-p-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`relative flex-1 px-3 py-3 text-sm font-semibold transition ${tab === t.id ? 'text-ink' : 'text-muted hover:text-ink'}`}
          >
            {t.label}
            {tab === t.id && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded bg-accent" />}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`${uid}-p-main`}
        aria-labelledby={`${uid}-main`}
        className={tab === 'main' ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}
      >
        {main}
      </div>
      {tab === 'analysis' && (
        <div
          role="tabpanel"
          id={`${uid}-p-analysis`}
          aria-labelledby={`${uid}-analysis`}
          className="flex min-h-0 flex-1 flex-col"
        >
          {analysis}
        </div>
      )}
    </div>
  );
}
