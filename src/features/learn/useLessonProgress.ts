import { useCallback, useEffect, useState } from 'react';
import { getAllLessonProgress, getVisitedLeaves, markLeafVisited, recordActivity } from '@/db/progressRepo';

export function useLessonProgress(openingId: string) {
  const [visited, setVisited] = useState<Set<string>>(new Set());
  useEffect(() => {
    let alive = true;
    getVisitedLeaves(openingId).then((v) => alive && setVisited(v));
    return () => {
      alive = false;
    };
  }, [openingId]);
  const markVisited = useCallback(
    async (leaf: string) => {
      const next = await markLeafVisited(openingId, leaf);
      setVisited(next);
    },
    [openingId],
  );
  return { visited, markVisited };
}

export function useAllLessonProgress(): Map<string, Set<string>> {
  const [map, setMap] = useState<Map<string, Set<string>>>(new Map());
  useEffect(() => {
    let alive = true;
    getAllLessonProgress().then((m) => alive && setMap(m));
    return () => {
      alive = false;
    };
  }, []);
  return map;
}

export { recordActivity };
