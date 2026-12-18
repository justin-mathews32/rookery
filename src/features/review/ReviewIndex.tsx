import { ClipboardCheck, Trash2, Upload } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Segmented } from '@/components/ui/Segmented';
import { deleteGame, getGames, saveGame } from '@/db/gamesRepo';
import { BOT_LEVELS } from '@/engine/bots';
import { parsePgn } from '@/lib/chess/moves';
import type { Result, SavedGame } from '@/lib/play/game';
import { toast } from '@/stores/toastStore';

const toResult = (r: string | undefined): Result => (r === '1-0' || r === '0-1' || r === '1/2-1/2' ? r : '*');

/** Save a PGN as a reviewable game. Returns the new game id, or null if the PGN is not a game. */
export async function importPgn(pgn: string, userSide: 'white' | 'black'): Promise<number | null> {
  const parsed = parsePgn(pgn);
  if (!parsed || parsed.moves.length === 0) return null;
  return saveGame({
    pgn,
    startFen: parsed.startFen,
    result: toResult(parsed.headers.Result),
    reason: 'agreement',
    userSide,
    botLevel: 'imported',
    openingId: null,
    timeControl: 'none',
    startedAt: Date.now(),
    finishedAt: Date.now(),
    plies: parsed.moves.length,
    hintsUsed: 0,
  });
}

export function ReviewIndex() {
  const navigate = useNavigate();
  const [games, setGames] = useState<SavedGame[] | null>(null);
  const [pgn, setPgn] = useState('');
  const [side, setSide] = useState<'white' | 'black'>('white');

  const load = useCallback(() => getGames(100).then(setGames), []);
  useEffect(() => {
    void load();
  }, [load]);

  const doImport = async () => {
    const id = await importPgn(pgn, side);
    if (id === null) {
      toast('Could not read that PGN', 'error');
      return;
    }
    navigate(`/review/${id}?auto=1`);
  };

  return (
    <div className="mx-auto max-w-3xl p-4 desk:p-8">
      <div className="mb-6 flex items-center gap-3">
        <ClipboardCheck size={26} className="text-accent" />
        <div>
          <h1 className="text-2xl font-extrabold">Review</h1>
          <p className="text-sm text-muted">Find out where a game was won or lost. Every move is graded.</p>
        </div>
      </div>

      <section className="mb-8 rounded-card bg-panel p-5 shadow-card" aria-label="Import a game">
        <h2 className="mb-2 font-bold">Review a game from a PGN</h2>
        <textarea
          aria-label="PGN to review"
          value={pgn}
          onChange={(e) => setPgn(e.target.value)}
          rows={4}
          placeholder="Paste a PGN here, for example from a game you played elsewhere."
          className="w-full rounded-control border border-line bg-panel-2 p-3 text-sm"
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Segmented<'white' | 'black'> label="You played" value={side} onChange={setSide} options={[{ value: 'white', label: 'I was White' }, { value: 'black', label: 'I was Black' }]} />
          <Button variant="primary" disabled={!pgn.trim()} onClick={doImport}>
            <Upload size={16} /> Analyze
          </Button>
        </div>
      </section>

      <h2 className="mb-3 text-lg font-bold">Your games</h2>
      {games === null ? null : games.length === 0 ? (
        <div className="rounded-card bg-panel shadow-card">
          <EmptyState icon={ClipboardCheck} title="No games yet">
            Play a game against the engine, or paste a PGN above, and it will show up here.
            <div className="mt-3">
              <Link to="/play" className="text-accent underline">Play a game</Link>
            </div>
          </EmptyState>
        </div>
      ) : (
        <ul className="divide-y divide-line rounded-card bg-panel shadow-card" data-testid="games-list">
          {games.map((g) => {
            const won = g.result === '1/2-1/2' || g.result === '*' ? null : (g.result === '1-0') === (g.userSide === 'white');
            return (
              <li key={g.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className={`w-14 shrink-0 rounded-full px-2 py-0.5 text-center text-xs font-bold ${won === null ? 'bg-raise text-muted' : won ? 'bg-accent/20 text-accent' : 'bg-danger/20 text-danger-text'}`}>
                  {g.result === '*' ? '—' : won === null ? 'Draw' : won ? 'Win' : 'Loss'}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {g.botLevel === 'imported' ? 'Imported game' : `vs ${BOT_LEVELS.find((l) => l.id === g.botLevel)?.name ?? g.botLevel}`} · {g.plies} moves
                </span>
                <span className="text-xs text-muted">{new Date(g.finishedAt).toLocaleDateString()}</span>
                <Link to={`/review/${g.id}`} className="font-semibold text-accent hover:underline">
                  Review
                </Link>
                <button
                  aria-label="Delete game"
                  onClick={async () => {
                    await deleteGame(g.id!);
                    void load();
                  }}
                  className="rounded p-1 text-muted hover:bg-raise hover:text-danger-text"
                >
                  <Trash2 size={15} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
