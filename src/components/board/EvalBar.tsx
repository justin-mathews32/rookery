import { winPercent } from '@/lib/review/winProbability';

export interface EvalBarProps {
  /** Centipawns from White's point of view. */
  cp?: number | null;
  /** Mate in N from White's point of view (negative = Black mates). */
  mate?: number | null;
  orientation: 'white' | 'black';
  loading?: boolean;
}

export function evalLabel(cp?: number | null, mate?: number | null): string {
  if (mate != null) return `M${Math.abs(mate)}`;
  if (cp == null) return '–';
  const v = Math.abs(cp) / 100;
  return v.toFixed(1);
}

export function EvalBar({ cp, mate, orientation, loading }: EvalBarProps) {
  let whitePct = 50;
  if (mate != null) whitePct = mate > 0 ? 100 : mate < 0 ? 0 : 50;
  else if (cp != null) whitePct = winPercent(cp);
  const whiteLeads = mate != null ? mate > 0 : (cp ?? 0) >= 0;
  const label = evalLabel(cp, mate);
  const flipped = orientation === 'black';
  const text = `${loading ? 'Calculating' : 'Evaluation'}: ${
    mate != null ? `mate in ${Math.abs(mate)} for ${mate > 0 ? 'White' : 'Black'}` : cp == null ? 'not available' : `${cp >= 0 ? '+' : '−'}${(Math.abs(cp) / 100).toFixed(1)}`
  }`;
  return (
    <div
      className={`relative w-5 shrink-0 self-stretch overflow-hidden rounded bg-[#403d39] shadow-inner ${loading ? 'opacity-90' : ''}`}
      role="img"
      aria-label={text}
      title={text}
      data-testid="eval-bar"
    >
      <div
        className={`absolute inset-x-0 bg-[#f1f1ef] transition-[height] duration-300 ease-out ${flipped ? 'top-0' : 'bottom-0'}`}
        style={{ height: `${whitePct}%` }}
      />
      <span
        className={`absolute inset-x-0 text-center text-[10px] font-bold leading-none ${
          whiteLeads !== flipped ? 'bottom-1 text-[#403d39]' : 'top-1 text-[#e8e6e3]'
        }`}
        style={{ [whiteLeads !== flipped ? 'bottom' : 'top']: 4 }}
      >
        {label}
      </span>
    </div>
  );
}
