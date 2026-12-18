import { Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { useResolvedMode } from '@/stores/useApplyTheme';
import { useSettings } from '@/stores/settingsStore';

const BTN =
  'flex h-10 w-10 items-center justify-center rounded-control text-muted transition hover:bg-raise hover:text-ink active:scale-95';

/** Light/dark switch. The choice is remembered across visits (Settings has the full set: light, dark or follow the device). */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const mode = useResolvedMode();
  const set = useSettings((s) => s.set);
  const next = mode === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      onClick={() => set('mode', next)}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      data-testid="theme-toggle"
      className={`${BTN} ${className}`}
    >
      {mode === 'dark' ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
    </button>
  );
}

/** Mute or unmute the move sounds. */
export function SoundToggle({ className = '' }: { className?: string }) {
  const sound = useSettings((s) => s.sound);
  const set = useSettings((s) => s.set);
  return (
    <button
      type="button"
      onClick={() => set('sound', !sound)}
      aria-label={sound ? 'Mute sounds' : 'Unmute sounds'}
      aria-pressed={!sound}
      title={sound ? 'Mute sounds' : 'Unmute sounds'}
      data-testid="sound-toggle"
      className={`${BTN} ${className}`}
    >
      {sound ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}
    </button>
  );
}
