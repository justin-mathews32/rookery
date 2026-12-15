import { useEffect, useState } from 'react';
import { useRepertoire } from '@/data/useRepertoire';
import { getAllCards } from '@/db/srsRepo';
import { masteryByOpening } from '@/lib/drill/queue';

/** Mastery per opening id, 0..1, from the spaced-repetition cards. */
export function useMastery(): Map<string, number> {
  const { data } = useRepertoire();
  const [map, setMap] = useState<Map<string, number>>(new Map());
  useEffect(() => {
    if (!data) return;
    let alive = true;
    getAllCards().then((cards) => alive && setMap(masteryByOpening(data.openings, cards)));
    return () => {
      alive = false;
    };
  }, [data]);
  return map;
}

export type MasteryStatus = 'new' | 'learning' | 'mastered';
export function masteryStatus(v: number): MasteryStatus {
  if (v <= 0) return 'new';
  return v >= 0.8 ? 'mastered' : 'learning';
}
