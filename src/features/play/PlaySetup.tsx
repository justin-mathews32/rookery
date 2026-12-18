import { Bot, Clock, Palette, PlayCircle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '@/components/board/Avatar';
import { MiniBoard } from '@/components/board/MiniBoard';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import type { Opening } from '@/data/types';
import { BOT_LEVELS } from '@/engine/bots';
import { TIME_CONTROLS, type SavedGame } from '@/lib/play/game';

export interface PlayConfig {
  userSide: 'white' | 'black';
  openingId: string | null;
  /** 'follow': the bot plays the opponent's book replies while you stay in the line. 'from-end': start after the main line. */
  bookMode: 'follow' | 'from-end';
  botLevel: string;
  timeControl: string;
}

type SideChoice = 'white' | 'black' | 'random';

export function PlaySetup({
  openings, initialOpening, recent, onStart,
}: { openings: Opening[]; initialOpening: string; recent: SavedGame[]; onStart: (c: PlayConfig) => void }) {
  const initial = openings.find((o) => o.id === initialOpening);
  const [side, setSide] = useState<SideChoice>(initial ? initial.side : 'white');
  const [openingId, setOpeningId] = useState(initial?.id ?? '');
  const [bookMode, setBookMode] = useState<'follow' | 'from-end'>('follow');
  const [level, setLevel] = useState('bot-800');
  const [tc, setTc] = useState('none');

  const opening = openings.find((o) => o.id === openingId);

  const pickOpening = (id: string) => {
    setOpeningId(id);
    const o = openings.find((x) => x.id === id);
    if (o && bookMode === 'follow') setSide(o.side);
  };

  const start = () => {
    let userSide: 'white' | 'black';
    if (opening && bookMode === 'follow') userSide = opening.side;
    else userSide = side === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : side;
    onStart({ userSide, openingId: opening ? opening.id : null, bookMode, botLevel: level, timeControl: tc });
  };

  const section = (icon: React.ReactNode, title: string, children: React.ReactNode, testId?: string) => (
    <section className="border-b border-line/60 pb-5 last:border-0 last:pb-0" data-testid={testId}>
      <h2 className="mb-3 flex items-center gap-2 text-[15px] font-extrabold">
        <span className="text-accent">{icon}</span>
        {title}
      </h2>
      {children}
    </section>
  );

  const followLocksSide = !!opening && bookMode === 'follow';

  const previewSide = followLocksSide ? opening!.side : side === 'black' ? 'black' : 'white';
  const botLevel = BOT_LEVELS.find((l) => l.id === level);
  const strip = (name: string, sub: string, bot: boolean) => (
    <div className="flex items-center gap-2.5 px-0.5 py-0.5">
      <Avatar name={name} bot={bot} />
      <div className="leading-tight">
        <div className="text-sm font-bold">{name}</div>
        <div className="text-xs text-muted">{sub}</div>
      </div>
    </div>
  );
  const botStrip = strip(botLevel?.name ?? 'Bot', `≈ ${botLevel ? (botLevel.approxElo >= 3000 ? 'max' : botLevel.approxElo) : ''}`, true);
  const youStrip = strip('You', previewSide === 'white' ? 'White' : 'Black', false);

  return (
    <div className="mx-auto max-w-6xl p-4 desk:p-8">
      <div className="mb-6 flex items-center gap-3">
        <PlayCircle size={30} className="text-accent" />
        <div>
          <h1 className="text-3xl font-black">Play</h1>
          <p className="text-sm text-muted">Play the engine, with or without an opening.</p>
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
        <div className="mx-auto flex w-full max-w-[520px] flex-col gap-2" aria-hidden="true">
          {previewSide === 'white' ? botStrip : youStrip}
          <MiniBoard fen="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1" orientation={previewSide} className="shadow-card" />
          {previewSide === 'white' ? youStrip : botStrip}
        </div>

        <div className="rounded-card bg-panel p-5 shadow-card desk:p-6">
          <div className="flex flex-col gap-5">
        {section(
          <Palette size={18} />,
          'Your color',
          <>
            <Segmented<SideChoice>
              label="Your color"
              value={followLocksSide ? (opening!.side) : side}
              onChange={setSide}
              options={[{ value: 'white', label: 'White' }, { value: 'black', label: 'Black' }, { value: 'random', label: 'Random' }]}
            />
            {followLocksSide && <p className="mt-2 text-xs text-muted">The opening you chose is played as {opening!.side}.</p>}
          </>,
        )}

        {section(
          <Clock size={18} />,
          'Time control',
          <Segmented label="Time control" value={tc} onChange={setTc} options={TIME_CONTROLS.map((t) => ({ value: t.id, label: t.label }))} />,
          'setup-time',
        )}

        {section(
          <PlayCircle size={18} />,
          'Opening (optional)',
          <>
            <label>
              <span className="sr-only">Opening</span>
              <select
                value={openingId}
                onChange={(e) => pickOpening(e.target.value)}
                aria-label="Opening to play"
                className="w-full rounded-control border border-line bg-panel-2 px-3 py-2.5 text-sm"
              >
                <option value="">No opening, just play</option>
                {(['white', 'black'] as const).map((s) => (
                  <optgroup key={s} label={s === 'white' ? 'As White' : 'As Black'}>
                    {openings.filter((o) => o.side === s).map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            {opening && (
              <div className="mt-3">
                <Segmented<'follow' | 'from-end'>
                  label="How to use the opening"
                  value={bookMode}
                  onChange={(m) => {
                    setBookMode(m);
                    if (m === 'follow' && opening) setSide(opening.side);
                  }}
                  options={[{ value: 'follow', label: 'Play the line' }, { value: 'from-end', label: 'Start after it' }]}
                />
                <p className="mt-2 text-xs text-muted">
                  {bookMode === 'follow'
                    ? 'You play your moves from memory. The bot answers with the usual replies while you stay in the line, and you are told when you leave it.'
                    : 'The main line is played for you and the game starts from the final position.'}
                </p>
              </div>
            )}
          </>,
          'setup-opening',
        )}

        {section(
          <Bot size={18} />,
          'Opponent strength',
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Bot level" data-testid="bot-levels">
            {BOT_LEVELS.map((l) => (
              <button
                key={l.id}
                role="radio"
                aria-checked={level === l.id}
                onClick={() => setLevel(l.id)}
                className={`rounded-control border px-2 py-2 text-left transition ${
                  level === l.id ? 'border-accent bg-accent/15' : 'border-line bg-panel-2 hover:bg-raise'
                }`}
              >
                <div className="text-sm font-bold">{l.name}</div>
                <div className="text-xs text-muted">≈ {l.approxElo >= 3000 ? 'max' : l.approxElo}</div>
              </button>
            ))}
          </div>,
        )}
          </div>
          <div className="mt-6 flex flex-col gap-3">
            <Button variant="primary" size="lg" className="w-full" onClick={start}>
              Start game
            </Button>
            <span className="text-center text-xs text-muted">Bot levels are approximate: they are tuned so stronger levels reliably beat weaker ones.</span>
          </div>
        </div>
      </div>

      {recent.length > 0 && (
        <section className="mt-10" aria-label="Recent games" data-testid="recent-games">
          <h2 className="mb-3 text-lg font-bold">Recent games</h2>
          <ul className="divide-y divide-line rounded-card bg-panel shadow-card">
            {recent.slice(0, 8).map((g) => {
              const won = g.result === '1/2-1/2' || g.result === '*' ? null : (g.result === '1-0') === (g.userSide === 'white');
              return (
                <li key={g.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <span className={`w-14 shrink-0 rounded-full px-2 py-0.5 text-center text-xs font-bold ${won === null ? 'bg-raise text-muted' : won ? 'bg-accent/20 text-accent' : 'bg-danger/20 text-danger-text'}`}>
                    {won === null ? 'Draw' : won ? 'Win' : 'Loss'}
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    vs {BOT_LEVELS.find((l) => l.id === g.botLevel)?.name ?? g.botLevel} · {g.plies} moves
                  </span>
                  <span className="text-xs text-muted">{new Date(g.finishedAt).toLocaleDateString()}</span>
                  <Link to={`/review/${g.id}`} className="text-xs font-semibold text-accent hover:underline">
                    Review
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
