import { Toggle } from '@/components/ui/Toggle';
import { useSettings } from '@/stores/settingsStore';

/** In Analyze the engine's and the hint arrows start hidden; this turns them on. Your own arrows are never affected. */
export function ArrowsToggle() {
  const on = useSettings((s) => s.analyzeArrows);
  const set = useSettings((s) => s.set);
  return (
    <label className="flex items-center justify-between gap-3 text-sm" data-testid="arrows-toggle">
      <span>
        <span className="block font-semibold">Engine and hint arrows</span>
        <span className="block text-xs text-muted">
          Your own right-click arrows and red squares always work.
        </span>
      </span>
      <Toggle label="Show engine and hint arrows" checked={on} onChange={(v) => set('analyzeArrows', v)} />
    </label>
  );
}
