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

/** A wooden "knock": click transient + inharmonic resonances + a little low-body weight. */
function knock(freq: number, opts: { decay?: number; click?: number; body?: number; seed?: number; lengthMs?: number } = {}): Float32Array {
  const { decay = 0.03, click = 0.7, body = 0.3, seed = 1, lengthMs = 200 } = opts;
  const out = new Float32Array(N(lengthMs));
  const noise = rng(seed);
  // wood-like (inharmonic) partial ratios, amplitudes and relative decay times
  const partials: [number, number, number][] = [
    [1, 1, 1],
    [1.78, 0.62, 0.72],
    [2.93, 0.36, 0.5],
    [4.41, 0.2, 0.34],
    [6.2, 0.1, 0.22],
  ];
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    let v = 0;
    for (const [ratio, amp, d] of partials) v += amp * Math.sin(2 * Math.PI * freq * ratio * t) * Math.exp(-t / (decay * d));
    v += body * Math.sin(2 * Math.PI * freq * 0.5 * t) * Math.exp(-t / (decay * 0.9)); // body
    // click: very short band-limited noise burst
    if (t < 0.006) v += click * noise() * Math.exp(-t / 0.0012);
    out[i] = v;
  }
  return out;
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

// Quiet, dry move knock; three slightly different pitches so repeats do not sound identical.
[[640, 11], [590, 12], [690, 13]].forEach(([f, seed], i) => {
  sounds[i === 0 ? 'move' : `move${i + 1}`] = { samples: knock(f!, { decay: 0.028, seed: seed!, lengthMs: 170 }), level: 0.55 };
});

// Capture: a firmer, lower knock followed immediately by the capturing piece landing.
[[500, 21], [470, 22]].forEach(([f, seed], i) => {
  const b = blank(300);
  mix(b, knock(f!, { decay: 0.04, click: 0.9, body: 0.45, seed: seed!, lengthMs: 220 }));
  mix(b, knock(f! * 1.16, { decay: 0.034, click: 0.8, seed: seed! + 5, lengthMs: 200 }), 34, 0.85);
  sounds[i === 0 ? 'capture' : 'capture2'] = { samples: b, level: 0.8 };
});

// Check: the move knock plus a short bright alert.
sounds.check = (() => {
  const b = blank(520);
  mix(b, knock(700, { decay: 0.03, seed: 31, lengthMs: 200 }));
  mix(b, bell(1568, { decay: 0.13, gain: 0.55, lengthMs: 420 }), 60);
  mix(b, bell(2093, { decay: 0.1, gain: 0.3, lengthMs: 360 }), 90);
  return { samples: b, level: 0.78 };
})();

// Castling: two knocks, the king and then the rook.
sounds.castle = (() => {
  const b = blank(360);
  mix(b, knock(560, { decay: 0.032, seed: 41, lengthMs: 190 }));
  mix(b, knock(760, { decay: 0.028, seed: 42, lengthMs: 190 }), 115, 0.9);
  return { samples: b, level: 0.65 };
})();

// Promotion: a knock and a rising two-note chime.
sounds.promote = (() => {
  const b = blank(760);
  mix(b, knock(640, { decay: 0.03, seed: 51, lengthMs: 190 }));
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

// Notification tick (wrong move in drills, and similar).
sounds.notify = (() => {
  const b = blank(300);
  mix(b, knock(880, { decay: 0.02, click: 0.6, body: 0.1, seed: 61, lengthMs: 140 }));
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
