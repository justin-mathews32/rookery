import type { ReactNode } from 'react';

export type ChipTone = 'accent' | 'info' | 'muted' | 'warn' | 'danger' | 'plain';

const TONES: Record<ChipTone, string> = {
  accent: 'bg-accent/20 text-accent',
  info: 'bg-info/20 text-info',
  muted: 'bg-white/10 text-muted',
  warn: 'bg-warn/20 text-warn',
  danger: 'bg-danger/20 text-danger-text',
  plain: 'border border-line text-muted',
};

/** A small label. */
export function Chip({ tone = 'muted', title, children }: { tone?: ChipTone; title?: string; children: ReactNode }) {
  return (
    <span title={title} className={`inline-flex items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${TONES[tone]}`}>
      {children}
    </span>
  );
}
