import { useCallback, useEffect, useState } from 'react';
import { useRepertoire } from '@/data/useRepertoire';
import { getAllCards } from '@/db/srsRepo';
import { getAllLessonProgress } from '@/db/progressRepo';
import { getSavedPositions } from '@/db/savedPositionsRepo';
import { dueQueue, type DueQueue } from '@/lib/drill/queue';
import type { SrsCard } from '@/lib/srs/scheduler';

export function useDueQueue(): { queue: DueQueue | null; cards: SrsCard[]; refresh: () => void } {
  const { data } = useRepertoire();
  const [state, setState] = useState<{ queue: DueQueue; cards: SrsCard[] } | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!data) return;
    let alive = true;
    Promise.all([getAllCards(), getAllLessonProgress(), getSavedPositions()]).then(([cards, learned, saved]) => {
      if (alive) setState({ queue: dueQueue(data.openings, cards, learned, Date.now(), saved), cards });
    });
    return () => {
      alive = false;
    };
  }, [data, tick]);
  const refresh = useCallback(() => setTick((t) => t + 1), []);
  return { queue: state?.queue ?? null, cards: state?.cards ?? [], refresh };
}
