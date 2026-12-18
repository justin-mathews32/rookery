import type { MoveRecord } from '@/lib/chess/moves';
import { useSettings } from '@/stores/settingsStore';

export type SoundName = 'move' | 'capture' | 'check' | 'castle' | 'promote' | 'gameStart' | 'gameEnd' | 'notify';

/** Moves and captures have a few slightly different recordings so repeats do not sound identical. */
export const SOUND_FILES: Record<SoundName, readonly string[]> = {
  move: ['move', 'move2', 'move3'],
  capture: ['capture', 'capture2'],
  check: ['check'],
  castle: ['castle'],
  promote: ['promote'],
  gameStart: ['gameStart'],
  gameEnd: ['gameEnd'],
  notify: ['notify'],
};

let ctx: AudioContext | null = null;
const buffers = new Map<string, AudioBuffer>();
const loading = new Map<string, Promise<AudioBuffer | null>>();
let lastVariant = '';

function getCtx(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  return ctx;
}

async function load(name: string): Promise<AudioBuffer | null> {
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
  const files = SOUND_FILES[name];
  // pick a variant, never the same one twice in a row
  const choices = files.length > 1 ? files.filter((f) => f !== lastVariant) : files;
  const file = choices[Math.floor(Math.random() * choices.length)]!;
  lastVariant = file;
  const buf = await load(file);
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
