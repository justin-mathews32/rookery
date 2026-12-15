import type { WorkerLike } from '@/engine/types';

const UCI_REPLY = [
  'id name Fake Fish 1',
  'option name MultiPV type spin default 1 min 1 max 256',
  'option name Skill Level type spin default 20 min 0 max 20',
  'option name UCI_LimitStrength type check default false',
  'option name UCI_Elo type spin default 1320 min 1320 max 3190',
  'uciok',
];

/** Scriptable stand-in for the Stockfish worker. */
export class FakeWorker implements WorkerLike {
  onmessage: WorkerLike['onmessage'] = null;
  onerror: WorkerLike['onerror'] = null;
  sent: string[] = [];
  terminated = false;
  /** When true, `stop` immediately produces a bestmove (like a real engine). */
  autoBestOnStop = true;

  postMessage(message: string): void {
    this.sent.push(message);
    if (message === 'uci') queueMicrotask(() => UCI_REPLY.forEach((l) => this.emit(l)));
    else if (message === 'isready') queueMicrotask(() => this.emit('readyok'));
    else if (message === 'stop' && this.autoBestOnStop) queueMicrotask(() => this.emit('bestmove e2e4'));
  }

  terminate(): void {
    this.terminated = true;
  }

  emit(line: string): void {
    this.onmessage?.({ data: line });
  }

  goCommands(): string[] {
    return this.sent.filter((s) => s.startsWith('go'));
  }
}

export const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
