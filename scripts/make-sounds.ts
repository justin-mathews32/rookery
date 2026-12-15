// Synthesizes the app's sound effects (original, CC0). Run: npx tsx scripts/make-sounds.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SR = 44100;

function lowpassNoise(len: number, cutoff: number, seed: number): Float32Array {
  const out = new Float32Array(len);
  let s = seed;
  let y = 0;
  const a = Math.exp(-2 * Math.PI * cutoff / SR);
  for (let i = 0; i < len; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const n = s / 2147483648 - 1;
    y = (1 - a) * n + a * y;
    out[i] = y;
  }
  return out;
}

function mix(buf: Float32Array, src: Float32Array, at = 0, gain = 1): void {
  for (let i = 0; i < src.length && at + i < buf.length; i++) buf[at + i]! += src[i]! * gain;
}

function thud(ms: number, freq: number, decay: number, noiseGain: number, seed: number): Float32Array {
  const len = Math.floor((SR * ms) / 1000);
  const out = new Float32Array(len);
  const noise = lowpassNoise(len, 2800, seed);
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const env = Math.exp(-t / decay);
    const f = freq * (1 + 0.6 * Math.exp(-t / 0.01));
    out[i] = (Math.sin(2 * Math.PI * f * t) * 0.7 + noise[i]! * noiseGain * 6) * env;
  }
  return out;
}

function tone(ms: number, freq: number, decay: number): Float32Array {
  const len = Math.floor((SR * ms) / 1000);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const attack = Math.min(1, t / 0.004);
    out[i] = (Math.sin(2 * Math.PI * freq * t) + 0.3 * Math.sin(4 * Math.PI * freq * t)) * Math.exp(-t / decay) * attack * 0.5;
  }
  return out;
}

function toWav(samples: Float32Array): Buffer {
  let peak = 0;
  for (const v of samples) peak = Math.max(peak, Math.abs(v));
  const scale = peak > 0 ? 0.85 / peak : 1;
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * scale)) * 32767), i * 2));
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(SR, 24);
  header.writeUInt32LE(SR * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

const blank = (ms: number) => new Float32Array(Math.floor((SR * ms) / 1000));
const at = (ms: number) => Math.floor((SR * ms) / 1000);

const sounds: Record<string, Float32Array> = {};

sounds.move = thud(90, 170, 0.022, 0.5, 1);
sounds.capture = (() => {
  const b = blank(160);
  mix(b, thud(150, 130, 0.035, 1, 7));
  mix(b, thud(110, 90, 0.03, 0.7, 9), at(14), 0.8);
  return b;
})();
sounds.check = (() => {
  const b = blank(420);
  mix(b, thud(90, 170, 0.022, 0.5, 3));
  mix(b, tone(360, 880, 0.12), at(40), 0.55);
  mix(b, tone(300, 1320, 0.09), at(70), 0.3);
  return b;
})();
sounds.castle = (() => {
  const b = blank(260);
  mix(b, thud(90, 170, 0.022, 0.5, 11));
  mix(b, thud(90, 200, 0.022, 0.5, 13), at(120), 0.9);
  return b;
})();
sounds.promote = (() => {
  const b = blank(520);
  [523, 659, 784, 1047].forEach((f, i) => mix(b, tone(300, f, 0.1), at(i * 70), 0.5));
  return b;
})();
sounds.gameEnd = (() => {
  const b = blank(1100);
  [[440, 554, 659], [392, 494, 587]].forEach((chord, i) => chord.forEach((f) => mix(b, tone(700, f, 0.25), at(i * 260), 0.35)));
  return b;
})();
sounds.notify = (() => {
  const b = blank(300);
  mix(b, tone(250, 740, 0.08), 0, 0.6);
  return b;
})();

const dir = join(process.cwd(), 'public', 'sounds');
mkdirSync(dir, { recursive: true });
for (const [name, samples] of Object.entries(sounds)) writeFileSync(join(dir, `${name}.wav`), toWav(samples));
console.log(`wrote ${Object.keys(sounds).length} sounds to ${dir}`);
