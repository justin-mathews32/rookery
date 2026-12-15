import type { OpeningSource, TrapSource } from '../types';
import { TRAPS } from './traps';
import { antiThreat } from './anti-threat';
import { blackD4 } from './black-d4';
import { blackE4 } from './black-e4';
import { whiteD4 } from './white-d4';
import { whiteE4 } from './white-e4';

export const OPENING_SOURCES: OpeningSource[] = [...whiteE4, ...whiteD4, ...blackE4, ...blackD4, ...antiThreat];
export const TRAP_SOURCES: TrapSource[] = TRAPS;
