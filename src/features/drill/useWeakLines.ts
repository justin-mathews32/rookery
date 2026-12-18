import { useEffect, useState } from 'react';
import { useRepertoire } from '@/data/useRepertoire';
import { getAllCards } from '@/db/srsRepo';
import { weakLines, type WeakLine } from '@/lib/drill/weak';

/** The lines the learner is weakest on, from saved mistakes and review history. null while loading. */
export function useWeakLines(tick: number): WeakLine[] | null {
  const { data } = useRepertoire();
  const [weak, setWeak] = useState<WeakLine[] | null>(null);
  useEffect(() => {
    if (!data) return;
    let alive = true;
    getAllCards().then((cards) => {
      if (alive) setWeak(weakLines(data.openings, cards));
    });
    return () => {
      alive = false;
    };
  }, [data, tick]);
  return weak;
}
