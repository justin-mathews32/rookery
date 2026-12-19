import { winPercent } from '@/lib/review/winProbability';

export interface EvalBarProps {
  /** Centipawns from White's point of view. */
  cp?: number | null;
  /** Mate in N from White's point of view (negative = Black mates). */
  mate?: number | null;
  orientation: 'white' | 'black';
  loading?: boolean;
  /** Final result of the viewed position, shown instead of an evaluation. */
  result?: '1-0' | '0-1' | '½-½';
  /** A thin bar above the board instead of a vertical one beside it (used on phones). */
  horizontal?: boolean;
  /** Test id; the analysis panel's own bar uses another so it never clashes with the board's. */
  testId?: string;
}

export function evalLabel(cp?: number | null, mate?: number | null): string {
  if (mate != null) return `M${Math.abs(mate)}`;
  if (cp == null) return '–';
  const v = Math.abs(cp) / 100;
  return v.toFixed(1);
}

export function EvalBar({
  cp,
  mate,
  orientation,
  loading,
  result,
  horizontal,
  testId = 'eval-bar',
}: EvalBarProps) {
  let whitePct = 50;
  if (result) whitePct = result === '1-0' ? 100 : result === '0-1' ? 0 : 50;
  else if (mate != null) whitePct = mate > 0 ? 100 : mate < 0 ? 0 : 50;
  else if (cp != null) whitePct = winPercent(cp);
  const whiteLeads = result ? result !== '0-1' : mate != null ? mate > 0 : (cp ?? 0) >= 0;
  const label = result ?? evalLabel(cp, mate);
  const flipped = orientation === 'black';
  const text = result
    ? `Result ${result}`
    : `${loading ? 'Calculating' : 'Evaluation'}: ${
        mate != null
          ? `mate in ${Math.abs(mate)} for ${mate > 0 ? 'White' : 'Black'}`
          : cp == null
            ? 'not available'
            : `${cp >= 0 ? '+' : '−'}${(Math.abs(cp) / 100).toFixed(1)}`
      }`;
  if (horizontal) {
    // White's share fills from the left (from the right when the board is flipped).
    return (
      <div
        className={`relative h-5 w-full overflow-hidden rounded-chip bg-eval-black ring-1 ring-line ${loading ? 'opacity-90' : ''}`}
        role="img"
        aria-label={text}
        title={text}
        data-testid={testId}
      >
        <div
          className={`absolute inset-y-0 bg-eval-white transition-[width] duration-300 ease-out ${flipped ? 'right-0' : 'left-0'}`}
          style={{ width: `${whitePct}%` }}
        />
        <span
          className={`absolute inset-y-0 flex items-center px-2 text-xs font-bold leading-none ${
            whiteLeads !== flipped ? 'left-0 text-eval-white-ink' : 'right-0 text-eval-black-ink'
          }`}
        >
          {label}
        </span>
      </div>
    );
  }
  return (
    <div
      className={`relative w-5 shrink-0 self-stretch overflow-hidden rounded-chip bg-eval-black shadow-inner ring-1 ring-line ${loading ? 'opacity-90' : ''}`}
      role="img"
      aria-label={text}
      title={text}
      data-testid={testId}
    >
      <div
        className={`absolute inset-x-0 bg-eval-white transition-[height] duration-300 ease-out ${flipped ? 'top-0' : 'bottom-0'}`}
        style={{ height: `${whitePct}%` }}
      />
      <span
        className={`absolute inset-x-0 text-center text-xs font-bold leading-none ${
          whiteLeads !== flipped ? 'bottom-1 text-eval-black-ink' : 'top-1 text-eval-white-ink'
        }`}
        style={{ [whiteLeads !== flipped ? 'bottom' : 'top']: 4 }}
      >
        {label}
      </span>
    </div>
  );
}
