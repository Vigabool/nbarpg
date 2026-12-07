import { type Play } from './content';
import { type Frame, type Game } from './engine';

// A possession as it plays out on the board: its frames and the order its beats are revealed.

export interface Replay {
  frames: Frame[];
  play: Play | null;
  before: Game;
  after: Game;
  possession: number;
}

type Beat = number | 'break';

/** The order beats are revealed: the party's frames, a pause, then the horde's turn. */
export function beatsOf(frames: Frame[]): Beat[] {
  const party = frames.flatMap((f, i) => (f.phase === 'party' ? [i] : []));
  const horde = frames.flatMap((f, i) => (f.phase === 'horde' ? [i] : []));
  return horde.length ? [...party, 'break', ...horde] : party;
}

export function currentFrame(frames: Frame[], beats: Beat[], beat: number): Frame | null {
  for (let i = Math.min(beat, beats.length) - 1; i >= 0; i--) {
    const b = beats[i];
    if (b !== 'break') return frames[b];
  }
  return null;
}
