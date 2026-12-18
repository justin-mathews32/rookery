import { formatClock } from '@/lib/clock';

export function Clock({ ms, active }: { ms: number; active?: boolean }) {
  const low = ms < 20_000;
  return (
    <div
      role="timer"
      aria-label={`Clock ${formatClock(ms)}`}
      className={`min-w-[84px] rounded-chip px-3 py-1.5 text-right font-mono text-xl font-bold tabular-nums ${
        active ? (low ? 'bg-danger text-white' : 'bg-clock-on text-clock-on-ink') : 'bg-clock-off text-muted'
      }`}
    >
      {formatClock(ms)}
    </div>
  );
}
