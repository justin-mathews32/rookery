import { Bot } from 'lucide-react';

export function Avatar({ name, bot, color }: { name: string; bot?: boolean; color?: string }) {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <div
      aria-hidden="true"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-chip text-sm font-bold text-white"
      style={{ background: color ?? (bot ? 'var(--color-avatar-bot)' : 'var(--color-avatar-you)') }}
    >
      {bot ? <Bot size={22} /> : initials}
    </div>
  );
}
