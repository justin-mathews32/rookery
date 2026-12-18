// Synthesizes the app's sound effects (original, CC0). Run: npx tsx scripts/make-sounds.ts
//
// The goal is the crisp, dry "wooden piece on a wooden board" feel of online chess: a short click
// transient plus a few fast-decaying, inharmonic resonances (modal synthesis), rather than a
// low thump. Nothing here is copied from any other site's audio.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SR = 44100;
const N = (ms: number) => Math.floor((SR * ms) / 1000);

/** Deterministic noise so regenerating gives identical files. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2147483648 - 1;
  };
}

function mix(dst: Float32Array, src: Float32Array, atMs = 0, gain = 1): void {
  const at = N(atMs);
  for (let i = 0; i < src.length && at + i < dst.length; i++) dst[at + i]! += src[i]! * gain;
}

/** One-pole low-pass, applied twice for a softer (-12 dB/oct) roll-off. */
function lowpass(buf: Float32Array, cutoffHz: number): Float32Array {
  const a = 1 - Math.exp((-2 * Math.PI * cutoffHz) / SR);
  const out = new Float32Array(buf.length);
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < buf.length; i++) {
    y1 += a * (buf[i]! - y1);
    y2 += a * (y1 - y2);
    out[i] = y2;
  }
  return out;
}

/** A few quiet early reflections, so the knock sounds like it happens on a board in a room. */
function room(buf: Float32Array, amount = 1): Float32Array {
  const out = Float32Array.from(buf);
  for (const [ms, g] of [[9, 0.16], [19, 0.1], [33, 0.06], [51, 0.035]] as const) {
    const at = N(ms);
    for (let i = 0; i + at < out.length; i++) out[i + at]! += buf[i]! * g * amount;
  }
  return out;
}

/**
 * A dry wooden "tok". Measurements of a real wooden-board recording (used only as a yardstick, nothing is
 * copied) show the energy falling by 20 dB within ~12 ms and 40 dB within ~45 ms, a low thump near 80 Hz
 * and a cluster of resonances between about 600 and 1100 Hz. This models that: a short low thump, a few
 * tightly-spaced fast-decaying resonances, and a tiny contact burst. Long ringing would sound like a
 * bell or a drum, not a piece on a board.
 */
function knock(
  freq: number,
  opts: { ring?: number; click?: number; thump?: number; thumpHz?: number; seed?: number; lengthMs?: number; bright?: number } = {},
): Float32Array {
  const { ring = 0.85, click = 0.5, thump = 0.55, thumpHz = 85, seed = 1, lengthMs = 170, bright = 4800 } = opts;
  const out = new Float32Array(N(lengthMs));
  const noise = rng(seed);
  // [frequency ratio, amplitude, decay time constant in ms]
  const partials: [number, number, number][] = [
    [1, 1, 9],
    [1.085, 0.7, 8],
    [1.31, 0.55, 7],
    [1.73, 0.3, 6],
    [2.4, 0.14, 4],
  ];
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    let v = 0;
    for (const [ratio, amp, tau] of partials) v += amp * Math.sin(2 * Math.PI * freq * ratio * t) * Math.exp(-t / ((tau * ring) / 1000));
    // low thump: starts a little sharp and settles
    const f = thumpHz * (1 + 0.25 * Math.exp(-t / 0.01));
    phase += (2 * Math.PI * f) / SR;
    v += thump * Math.sin(phase) * Math.exp(-t / (0.016 * ring));
    if (t < 0.008) v += click * noise() * Math.exp(-t / 0.0012);
    out[i] = v;
  }
  return room(lowpass(out, bright), 0.6);
}

/** A soft bell / chime: harmonic-ish partials with a slower decay. */
function bell(freq: number, opts: { decay?: number; gain?: number; lengthMs?: number } = {}): Float32Array {
  const { decay = 0.2, gain = 1, lengthMs = 700 } = opts;
  const out = new Float32Array(N(lengthMs));
  const partials: [number, number, number][] = [[1, 1, 1], [2.0, 0.32, 0.6], [2.76, 0.22, 0.45], [5.4, 0.08, 0.25]];
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const attack = Math.min(1, t / 0.003);
    let v = 0;
    for (const [ratio, amp, d] of partials) v += amp * Math.sin(2 * Math.PI * freq * ratio * t) * Math.exp(-t / (decay * d));
    out[i] = v * attack * gain;
  }
  return out;
}

const blank = (ms: number) => new Float32Array(N(ms));

function toWav(samples: Float32Array, level: number): Buffer {
  let peak = 0;
  for (const v of samples) peak = Math.max(peak, Math.abs(v));
  const scale = peak > 0 ? level / peak : 1;
  const fade = N(6); // avoid a click at the very end
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    const f = i > samples.length - fade ? (samples.length - i) / fade : 1;
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i]! * scale * f)) * 32767), i * 2);
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24);
  h.writeUInt32LE(SR * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

interface Sound {
  samples: Float32Array;
  level: number;
}
const sounds: Record<string, Sound> = {};

// Move: a dry wooden tok; three slightly different pitches so repeats do not sound identical.
[[640, 11, 82], [605, 12, 78], [675, 13, 88]].forEach(([f, seed, th], i) => {
  sounds[i === 0 ? 'move' : `move${i + 1}`] = { samples: knock(f!, { seed: seed!, thumpHz: th!, lengthMs: 180 }), level: 0.6 };
});

// Capture: firmer and a little higher in the mids, with a quick second tap as the captured piece is moved aside.
[[1020, 21], [960, 22]].forEach(([f, seed], i) => {
  const b = blank(340);
  mix(b, knock(f!, { ring: 1.0, click: 0.9, thump: 0.12, thumpHz: 95, seed: seed!, lengthMs: 200 }));
  mix(b, knock(f! * 0.8, { ring: 0.8, click: 0.5, thump: 0.1, thumpHz: 110, seed: seed! + 5, lengthMs: 160 }), 42, 0.75);
  sounds[i === 0 ? 'capture' : 'capture2'] = { samples: b, level: 0.85 };
});

// Check: the move knock plus a short bright alert.
sounds.check = (() => {
  const b = blank(520);
  mix(b, knock(700, { ring: 1.15, click: 0.7, seed: 31, lengthMs: 200 }));
  mix(b, bell(1568, { decay: 0.13, gain: 0.55, lengthMs: 420 }), 60);
  mix(b, bell(2093, { decay: 0.1, gain: 0.3, lengthMs: 360 }), 90);
  return { samples: b, level: 0.78 };
})();

// Castling: two knocks, the king and then the rook.
sounds.castle = (() => {
  const b = blank(360);
  mix(b, knock(600, { seed: 41, thumpHz: 80, lengthMs: 180 }));
  mix(b, knock(700, { seed: 42, thumpHz: 90, lengthMs: 180 }), 125, 0.9);
  return { samples: b, level: 0.65 };
})();

// Promotion: a knock and a rising two-note chime.
sounds.promote = (() => {
  const b = blank(760);
  mix(b, knock(640, { seed: 51, lengthMs: 180 }));
  mix(b, bell(988, { decay: 0.16, gain: 0.6, lengthMs: 520 }), 95);
  mix(b, bell(1319, { decay: 0.2, gain: 0.7, lengthMs: 620 }), 205);
  return { samples: b, level: 0.72 };
})();

// Game end: three soft, resolving bell notes.
sounds.gameEnd = (() => {
  const b = blank(1500);
  [[523, 0], [659, 170], [784, 340], [1047, 520]].forEach(([f, at], i) => mix(b, bell(f!, { decay: 0.34, gain: 0.5 + i * 0.08, lengthMs: 1100 }), at));
  return { samples: b, level: 0.7 };
})();

// Game start: a soft knock and a gentle two-note rising chime.
sounds.gameStart = (() => {
  const b = blank(700);
  mix(b, knock(640, { seed: 71, lengthMs: 180 }));
  mix(b, bell(659, { decay: 0.14, gain: 0.45, lengthMs: 480 }), 110);
  mix(b, bell(880, { decay: 0.18, gain: 0.5, lengthMs: 520 }), 200);
  return { samples: b, level: 0.62 };
})();

// Notification tick (wrong move in drills, and similar).
sounds.notify = (() => {
  const b = blank(300);
  mix(b, knock(980, { ring: 0.8, click: 0.6, thump: 0.1, seed: 61, lengthMs: 140 }));
  mix(b, bell(1760, { decay: 0.07, gain: 0.25, lengthMs: 220 }), 20);
  return { samples: b, level: 0.55 };
})();

const dir = join(process.cwd(), 'public', 'sounds');
mkdirSync(dir, { recursive: true });
for (const [name, s] of Object.entries(sounds)) writeFileSync(join(dir, `${name}.wav`), toWav(s.samples, s.level));

// A quick numeric report (this script cannot listen, so it checks what it can measure).
for (const [name, s] of Object.entries(sounds)) {
  let peak = 0;
  let energy = 0;
  let tail = 0;
  s.samples.forEach((v, i) => {
    peak = Math.max(peak, Math.abs(v));
    energy += v * v;
    if (i > s.samples.length - N(10)) tail = Math.max(tail, Math.abs(v));
  });
  console.log(`${name.padEnd(9)} ${String(Math.round((s.samples.length / SR) * 1000)).padStart(5)} ms  rms ${Math.sqrt(energy / s.samples.length).toFixed(3)}  tail-peak ${(tail / peak).toFixed(4)}`);
}
console.log(`wrote ${Object.keys(sounds).length} sounds to ${dir}`);
