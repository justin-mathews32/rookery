import { BookOpen, Search, SearchX } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BoardColumn } from '@/components/board/BoardColumn';
import { ControlsBar } from '@/components/board/ControlsBar';
import { useBoardKeys } from '@/components/board/useBoardKeys';
import { Workspace } from '@/components/layout/Workspace';
import { EmptyState } from '@/components/ui/EmptyState';
import { Segmented } from '@/components/ui/Segmented';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Opening, StyleTag } from '@/data/types';
import { useRepertoire } from '@/data/useRepertoire';
import { useVideoData } from '@/data/videoData';
import { firstMove } from '@/lib/repertoire/tree';
import { createGameStore } from '@/stores/gameStore';
import { useStore } from 'zustand';
import { masteryStatus, useMastery, type MasteryStatus } from '@/features/progress/useMastery';
import { ExplorerPanel } from './ExplorerPanel';
import { OpeningCard } from './OpeningCard';

type Side = 'all' | 'white' | 'black';
type First = 'all' | 'e4' | 'd4' | 'other';
const TAGS: StyleTag[] = ['aggressive', 'solid', 'trappy', 'positional'];

const explorerStore = createGameStore();

function Explorer() {
  const store = explorerStore;
  const state = useStore(store);
  const actions = useMemo(
    () => ({
      back: () => store.getState().step(-1),
      forward: () => store.getState().step(1),
      start: () => store.getState().toStart(),
      end: () => store.getState().toEnd(),
      flip: () => store.getState().flip(),
    }),
    [store],
  );
  useBoardKeys(actions);
  return (
    <Workspace
      board={<BoardColumn store={store} white={{ name: 'White' }} black={{ name: 'Black' }} hideEvalBar />}
      panel={
        <>
          <div className="min-h-0 flex-1 overflow-y-auto thin-scroll">
            <ExplorerPanel store={store} />
          </div>
          <ControlsBar
            canBack={state.ply > 0}
            canForward={state.ply < state.moves.length}
            onStart={actions.start}
            onBack={actions.back}
            onForward={actions.forward}
            onEnd={actions.end}
            onFlip={actions.flip}
          />
        </>
      }
    />
  );
}

function matches(o: Opening, q: string): boolean {
  if (!q) return true;
  const hay = `${o.name} ${o.eco} ${o.aliases.join(' ')} ${o.summary} ${o.side} ${o.tags.join(' ')}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

function Library() {
  const { data, error } = useRepertoire();
  const mastery = useMastery();
  const videoData = useVideoData();
  const [q, setQ] = useState('');
  const [side, setSide] = useState<Side>('all');
  const [first, setFirst] = useState<First>('all');
  const [diff, setDiff] = useState<0 | 1 | 2 | 3>(0);
  const [tags, setTags] = useState<StyleTag[]>([]);
  const [video, setVideo] = useState(false);
  const [status, setStatus] = useState<'all' | MasteryStatus>('all');

  const list = useMemo(() => {
    if (!data) return [];
    return data.openings.filter((o) => {
      if (!matches(o, q)) return false;
      if (side !== 'all' && o.side !== side) return false;
      const fm = firstMove(o);
      if (first !== 'all' && (first === 'other' ? fm === 'e4' || fm === 'd4' : fm !== first)) return false;
      if (diff && o.difficulty !== diff) return false;
      if (tags.length && !tags.every((t) => o.tags.includes(t))) return false;
      if (video && (videoData?.videosFor(o.id).length ?? 0) === 0) return false;
      if (status !== 'all' && masteryStatus(mastery.get(o.id) ?? 0) !== status) return false;
      return true;
    });
  }, [data, q, side, first, diff, tags, video, status, mastery, videoData]);

  return (
    <div className="mx-auto max-w-6xl p-4 desk:p-8">
      <div className="mb-6 flex flex-col gap-4 rounded-card bg-panel p-4 shadow-card">
        <label className="relative block">
          <span className="sr-only">Search openings</span>
          <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, ECO code or idea… (try “Caro”, “C50”, “gambit”)"
            className="w-full rounded-control border border-line bg-panel-2 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-accent"
          />
        </label>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
          <Segmented<Side> label="Side" value={side} onChange={setSide} options={[{ value: 'all', label: 'All' }, { value: 'white', label: 'White' }, { value: 'black', label: 'Black' }]} />
          <Segmented<First> label="First move" value={first} onChange={setFirst} options={[{ value: 'all', label: 'Any' }, { value: 'e4', label: '1.e4' }, { value: 'd4', label: '1.d4' }, { value: 'other', label: 'Other' }]} />
          <Segmented<0 | 1 | 2 | 3> label="Difficulty" value={diff} onChange={setDiff} options={[{ value: 0, label: 'Any' }, { value: 1, label: 'Easy' }, { value: 2, label: 'Medium' }, { value: 3, label: 'Hard' }]} />
          <Segmented<'all' | MasteryStatus> label="Mastery" value={status} onChange={setStatus} options={[{ value: 'all', label: 'All' }, { value: 'new', label: 'New' }, { value: 'learning', label: 'Learning' }, { value: 'mastered', label: 'Mastered' }]} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Style</span>
          {TAGS.map((t) => (
            <button
              key={t}
              aria-pressed={tags.includes(t)}
              onClick={() => setTags((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]))}
              className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition ${
                tags.includes(t) ? 'border-accent bg-accent/20 text-accent' : 'border-line text-muted hover:text-ink'
              }`}
            >
              {t}
            </button>
          ))}
          <label className="ml-auto flex items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={video} onChange={(e) => setVideo(e.target.checked)} className="accent-accent" />
            Has video
          </label>
        </div>
      </div>

      {error && <p role="alert" className="text-danger-text">Could not load the repertoire: {error}</p>}
      {!data && !error && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-72 rounded-card" />
          ))}
        </div>
      )}
      {data && (
        <>
          <p className="mb-3 text-sm text-muted" aria-live="polite" data-testid="result-count">
            {list.length} of {data.openings.length} openings
          </p>
          {list.length === 0 ? (
            <div className="rounded-card bg-panel shadow-card">
              <EmptyState icon={SearchX} title="No openings match">
                Try removing a filter or searching for something shorter, like “gambit” or “e4”.
              </EmptyState>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {list.map((o) => (
                <OpeningCard key={o.id} opening={o} mastery={mastery.get(o.id) ?? 0} hasVideo={(videoData?.videosFor(o.id).length ?? 0) > 0} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function LibraryPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'explorer' ? 'explorer' : 'library';
  return (
    <div>
      <div className="flex items-center gap-4 border-b border-line bg-panel px-4 py-3 desk:px-8">
        <BookOpen size={22} className="text-accent" />
        <h1 className="text-xl font-extrabold">Openings</h1>
        <div className="ml-4">
          <Segmented<'library' | 'explorer'>
            label="Openings view"
            value={tab}
            onChange={(v) => setParams(v === 'explorer' ? { tab: 'explorer' } : {})}
            options={[{ value: 'library', label: 'Library' }, { value: 'explorer', label: 'Explorer' }]}
          />
        </div>
      </div>
      {tab === 'library' ? <Library /> : <Explorer />}
    </div>
  );
}
