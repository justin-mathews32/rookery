import { useEffect } from 'react';
import { useDueQueue } from '@/features/drill/useDueQueue';
import { queueSize } from '@/lib/drill/queue';

/** Renders nothing; reports how many drills are due so the sidebar can show a badge. */
export function DueBadgeLoader({ onCount }: { onCount: (n: number) => void }) {
  const { queue } = useDueQueue();
  useEffect(() => {
    if (queue) onCount(queueSize(queue));
  }, [queue, onCount]);
  return null;
}
