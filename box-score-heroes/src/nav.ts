import { type Cls, type Play } from './content';

// Where the player is: the screen, and the pop-up open over it.

export type Screen = 'intro' | 'quick' | 'roster' | 'encounter' | 'assign' | 'games' | 'plan' | 'game' | 'halftime' | 'final';
export type Modal =
  | { kind: 'designer'; play?: Play; slot?: number }
  | { kind: 'library'; slot: number }
  | { kind: 'menu' }
  | { kind: 'guide'; focus?: string }
  | { kind: 'scout' }
  | { kind: 'enemy'; id: string }
  | { kind: 'hero'; cls: Cls }
  | { kind: 'recap' }
  | { kind: 'horde' }
  | { kind: 'calls' }
  | { kind: 'log' };
