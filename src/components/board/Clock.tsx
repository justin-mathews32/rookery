import { formatClock } from '@/lib/clock';

export function Clock({ ms, active }: { ms: number; active?: boolean }) {
  const low = ms < 20_000;
  return (
    <div
      role="timer"
      aria-label={`Clock ${formatClock(ms)}`}
      className={`min-w-[84px] rounded-md px-3 py-1.5 text-right font-mono text-xl font-bold tabular-nums ${
        active ? (low ? 'bg-danger text-white' : 'bg-[#f1f1ef] text-[#262421]') : 'bg-[#1f1d1b] text-muted'
      }`}
    >
      {formatClock(ms)}
    </div>
  );
}
