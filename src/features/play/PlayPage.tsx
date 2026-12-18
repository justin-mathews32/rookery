import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Skeleton } from '@/components/ui/Skeleton';
import { useRepertoire } from '@/data/useRepertoire';
import { getGames } from '@/db/gamesRepo';
import type { SavedGame } from '@/lib/play/game';
import { PlayGame } from './PlayGame';
import { PlaySetup, type PlayConfig } from './PlaySetup';

export function PlayPage() {
  const { data, error } = useRepertoire();
  const [params] = useSearchParams();
  const [config, setConfig] = useState<PlayConfig | null>(null);
  const [gameKey, setGameKey] = useState(0);
  const [recent, setRecent] = useState<SavedGame[]>([]);

  useEffect(() => {
    if (config) return;
    let alive = true;
    getGames(8).then((g) => alive && setRecent(g));
    return () => {
      alive = false;
    };
  }, [config]);

  if (error) return <p role="alert" className="p-8 text-danger-text">Could not load the repertoire: {error}</p>;
  if (!data)
    return (
      <div className="mx-auto grid max-w-4xl gap-4 p-8 sm:grid-cols-2" aria-busy="true">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-40 rounded-card" />
        ))}
      </div>
    );

  if (config)
    return (
      <PlayGame
        key={gameKey}
        config={config}
        rep={data}
        onNew={() => setConfig(null)}
        onRematch={() => {
          setConfig({ ...config, userSide: config.bookMode === 'follow' && config.openingId ? config.userSide : config.userSide === 'white' ? 'black' : 'white' });
          setGameKey((k) => k + 1);
        }}
      />
    );

  return (
    <PlaySetup
      openings={data.openings}
      initialOpening={params.get('opening') ?? ''}
      recent={recent}
      onStart={(c) => {
        setConfig(c);
        setGameKey((k) => k + 1);
      }}
    />
  );
}
