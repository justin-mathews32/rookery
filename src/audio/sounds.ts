import type { MoveRecord } from '@/lib/chess/moves';
import { useSettings } from '@/stores/settingsStore';

export type SoundName = 'move' | 'capture' | 'check' | 'castle' | 'promote' | 'gameEnd' | 'notify';

let ctx: AudioContext | null = null;
const buffers = new Map<SoundName, AudioBuffer>();
const loading = new Map<SoundName, Promise<AudioBuffer | null>>();

function getCtx(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  return ctx;
}

async function load(name: SoundName): Promise<AudioBuffer | null> {
  const cached = buffers.get(name);
  if (cached) return cached;
  const pending = loading.get(name);
  if (pending) return pending;
  const c = getCtx();
  if (!c) return null;
  const p = fetch(`${import.meta.env.BASE_URL}sounds/${name}.wav`)
    .then((r) => r.arrayBuffer())
    .then((b) => c.decodeAudioData(b))
    .then((buf) => {
      buffers.set(name, buf);
      return buf;
    })
    .catch(() => null);
  loading.set(name, p);
  return p;
}

export async function playSound(name: SoundName): Promise<void> {
  const { sound, volume } = useSettings.getState();
  if (!sound) return;
  const c = getCtx();
  if (!c) return;
  if (c.state === 'suspended') await c.resume().catch(() => undefined);
  const buf = await load(name);
  if (!buf) return;
  const src = c.createBufferSource();
  const gain = c.createGain();
  gain.gain.value = volume;
  src.buffer = buf;
  src.connect(gain).connect(c.destination);
  src.start();
}

export function soundForMove(m: MoveRecord): SoundName {
  if (m.isMate) return 'gameEnd';
  if (m.isCheck) return 'check';
  if (m.promotion) return 'promote';
  if (m.flags.includes('k') || m.flags.includes('q')) return 'castle';
  if (m.captured) return 'capture';
  return 'move';
}

export function playMoveSound(m: MoveRecord): void {
  void playSound(soundForMove(m));
}
