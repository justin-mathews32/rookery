import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SOUND_FILES, type SoundName } from '@/audio/sounds';

// The synthesizer cannot "listen", so these tests check what can be measured: every file exists, is a
// valid 16-bit mono WAV, has a sensible length for its job, does not clip, and ends in silence.
const LENGTH_MS: Record<SoundName, [number, number]> = {
  move: [80, 400], capture: [120, 600], check: [200, 900], castle: [150, 700], promote: [300, 1200], gameStart: [300, 1200], gameEnd: [800, 2500], notify: [80, 500],
};

function readWav(name: string) {
  const b = readFileSync(join(process.cwd(), 'public/sounds', `${name}.wav`));
  expect(b.toString('ascii', 0, 4)).toBe('RIFF');
  expect(b.toString('ascii', 8, 12)).toBe('WAVE');
  expect(b.readUInt16LE(20)).toBe(1); // PCM
  expect(b.readUInt16LE(22)).toBe(1); // mono
  expect(b.readUInt32LE(24)).toBe(44100);
  expect(b.readUInt16LE(34)).toBe(16);
  const n = b.readUInt32LE(40) / 2;
  const samples = Array.from({ length: n }, (_, i) => b.readInt16LE(44 + i * 2) / 32768);
  return { samples, ms: (n / 44100) * 1000 };
}

describe('sound effects', () => {
  for (const [sound, files] of Object.entries(SOUND_FILES) as [SoundName, readonly string[]][]) {
    for (const file of files) {
      it(`${file}.wav is a well-formed ${sound} sound`, () => {
        const { samples, ms } = readWav(file);
        const [lo, hi] = LENGTH_MS[sound];
        expect(ms).toBeGreaterThanOrEqual(lo);
        expect(ms).toBeLessThanOrEqual(hi);
        const peak = Math.max(...samples.map(Math.abs));
        expect(peak).toBeGreaterThan(0.3); // audible
        expect(peak).toBeLessThan(0.95); // no clipping
        const tail = Math.max(...samples.slice(-200).map(Math.abs));
        expect(tail).toBeLessThan(0.02); // fades out, no click at the end
      });
    }
  }

  it('moves and captures have several variants so repeats do not sound identical', () => {
    expect(SOUND_FILES.move.length).toBeGreaterThanOrEqual(2);
    expect(SOUND_FILES.capture.length).toBeGreaterThanOrEqual(2);
  });

  it('a capture is louder than an ordinary move', () => {
    const rms = (f: string) => {
      const { samples } = readWav(f);
      return Math.sqrt(samples.reduce((a, v) => a + v * v, 0) / samples.length) * Math.max(...samples.map(Math.abs));
    };
    expect(rms('capture')).toBeGreaterThan(rms('move'));
  });
});
