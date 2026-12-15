import { ArrowLeft, ExternalLink, GraduationCap, PlayCircle, Target, Zap } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from 'zustand';
import { BoardColumn } from '@/components/board/BoardColumn';
import { ControlsBar } from '@/components/board/ControlsBar';
import { MoveList } from '@/components/board/MoveList';
import { useBoardKeys } from '@/components/board/useBoardKeys';
import { Workspace } from '@/components/layout/Workspace';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs } from '@/components/ui/Tabs';
import type { Opening, Trap } from '@/data/types';
import { getOpening, getTrap } from '@/data/library';
import { useRepertoire } from '@/data/useRepertoire';
import { SearchX } from 'lucide-react';
import { gothamSearchUrl } from '@/lib/videos';
import { mainLinePath, nodeAtPath } from '@/lib/repertoire/tree';
import { createGameStore, type GameStore } from '@/stores/gameStore';
import { ExplorerPanel } from './ExplorerPanel';
import { TreeView } from './TreeView';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-5">
      <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">{title}</h3>
      {children}
    </section>
  );
}

function Overview({ o, traps }: { o: Opening; traps: Trap[] }) {
  const navigate = useNavigate();
  return (
    <div className="p-4 text-sm">
      <p className="mb-4 leading-relaxed text-ink/90">{o.summary}</p>
      <div className="mb-5 grid grid-cols-3 gap-2">
        <Button variant="primary" onClick={() => navigate(`/learn/${o.id}`)}>
          <GraduationCap size={16} /> Learn
        </Button>
        <Button onClick={() => navigate(`/drill?opening=${o.id}`)}>
          <Target size={16} /> Drill
        </Button>
        <Button onClick={() => navigate(`/play?opening=${o.id}`)}>
          <PlayCircle size={16} /> Play it
        </Button>
      </div>
      <Section title="Key ideas">
        <ul className="list-disc space-y-1 pl-5">
          {o.keyIdeas.map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ul>
      </Section>
      <Section title="Pawn structure">
        <p className="leading-relaxed">{o.pawnStructureNote}</p>
      </Section>
      <Section title="Common mistakes">
        <ul className="list-disc space-y-1 pl-5">
          {o.commonMistakes.map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ul>
      </Section>
      {traps.length > 0 && (
        <Section title="Traps">
          <ul className="space-y-2">
            {traps.map((t) => (
              <li key={t.id} className="rounded-lg bg-panel-2 p-3">
                <div className="mb-1 flex items-center gap-2 font-bold">
                  <Zap size={14} className="text-warn" /> {t.name}
                  <span className="ml-auto rounded bg-raise px-1.5 text-[11px] font-semibold text-muted">
                    {t.springer === 'white' ? 'White springs it' : 'Black springs it'}
                  </span>
                </div>
                <p className="mb-1 font-mono text-xs text-muted">{t.moves}</p>
                <p className="leading-relaxed">{t.explanation}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}

function Videos({ o }: { o: Opening }) {
  return (
    <div className="p-4 text-sm">
      {o.videos.length === 0 ? (
        <>
          <p className="mb-3 text-muted">No verified GothamChess video is linked to this opening yet.</p>
          <a
            href={gothamSearchUrl(o.name)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-raise px-4 py-2.5 font-semibold hover:bg-[#46423d]"
          >
            <ExternalLink size={16} /> Search GothamChess on YouTube
          </a>
        </>
      ) : (
        <p>{o.videos.length} videos</p>
      )}
    </div>
  );
}

function OpeningBody({ o, traps }: { o: Opening; traps: Trap[] }) {
  const store = useMemo<GameStore>(() => {
    const s = createGameStore();
    s.setState({ orientation: o.side });
    return s;
  }, [o.id, o.side]); // eslint-disable-line react-hooks/exhaustive-deps
  const mainLine = useMemo(() => mainLinePath(o.tree), [o]);
  useEffect(() => {
    store.getState().loadSan(mainLine, 0);
  }, [store, mainLine]);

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

  const path = state.moves.slice(0, state.ply).map((m) => m.san);
  const node = nodeAtPath(o.tree, path);
  const inBook = !!node;

  const whiteName = o.side === 'white' ? 'You' : 'Opponent';
  const blackName = o.side === 'black' ? 'You' : 'Opponent';

  const lineTab = (
    <div>
      <MoveList moves={state.moves} ply={state.ply} startFen={state.startFen} onSelect={state.goTo} />
      <div className="mx-3 mb-3 rounded-lg bg-panel-2 p-3 text-sm" data-testid="move-note">
        {state.ply === 0 ? (
          <p className="text-muted">Step through the line with ▶ or the arrow keys. Each move explains why it is played.</p>
        ) : node ? (
          <>
            {node.comment && <p className="mb-2 leading-relaxed">{node.comment}</p>}
            {node.plan && (
              <p className="leading-relaxed">
                <span className="font-bold text-accent">Plan: </span>
                {node.plan}
              </p>
            )}
          </>
        ) : (
          <p className="text-muted">This position is outside the opening tree. Use ◀ to return to the book line.</p>
        )}
      </div>
    </div>
  );

  return (
    <Workspace
      board={
        <BoardColumn
          store={store}
          white={{ name: whiteName }}
          black={{ name: blackName }}
          hideEvalBar
          shapes={node?.arrows.map((a) => ({ orig: a.from as never, dest: a.to as never, brush: a.color })) ?? []}
        />
      }
      panel={
        <>
          <div className="flex items-start gap-3 border-b border-line px-4 py-3">
            <Link to="/openings" aria-label="Back to openings" className="mt-1 rounded p-1 text-muted hover:bg-raise hover:text-ink">
              <ArrowLeft size={18} />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-extrabold leading-tight">{o.name}</h1>
              <div className="text-xs text-muted">
                {o.eco} · you play {o.side === 'white' ? 'White' : 'Black'} {!inBook && state.ply > 0 && <span className="text-warn">· out of book</span>}
              </div>
            </div>
          </div>
          <Tabs
            tabs={[
              { id: 'overview', label: 'Overview', content: <Overview o={o} traps={traps} /> },
              { id: 'line', label: 'Line', content: lineTab },
              {
                id: 'tree',
                label: 'Tree',
                content: <TreeView root={o.tree} current={path} onSelect={(p) => store.getState().loadSan(p)} />,
              },
              { id: 'explorer', label: 'Explorer', content: <ExplorerPanel store={store} /> },
              { id: 'videos', label: 'Videos', content: <Videos o={o} /> },
            ]}
          />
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

export function OpeningPage() {
  const { id = '' } = useParams();
  const { data, error } = useRepertoire();
  if (error) return <p role="alert" className="p-8 text-danger">Could not load the repertoire: {error}</p>;
  if (!data)
    return (
      <div className="mx-auto grid max-w-[1400px] gap-4 p-4 desk:grid-cols-[1fr_400px]" aria-busy="true">
        <Skeleton className="aspect-square max-h-[80vh] w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  const o = getOpening(data, id);
  if (!o)
    return (
      <div className="mx-auto max-w-xl p-8">
        <div className="rounded-xl bg-panel shadow-card">
          <EmptyState icon={SearchX} title="Opening not found">
            There is no opening called “{id}”. <Link to="/openings" className="text-accent underline">Browse the library</Link>.
          </EmptyState>
        </div>
      </div>
    );
  const traps = o.traps.map((t) => getTrap(data, t)).filter((t): t is Trap => !!t);
  return <OpeningBody o={o} traps={traps} />;
}
