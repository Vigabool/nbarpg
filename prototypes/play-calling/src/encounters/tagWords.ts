/**
 * What an encounter's own events say, beside their tags (each folder's tags.ts): in the Recap (log.ts), on the
 * possession summary's Defense page and in its compact summary (summary.tsx). The shared kinds are worded there; an
 * encounter's kinds are worded in its folder, and a kind with no words shows its own text, as the frame wrote it.
 */
import { CLASS_INFO, type Cls } from '../content';
import type { Box, Row } from '../summary';

export interface TagWords<T> {
  /** The Recap's horde line: what this beat scored, in a few words ("pillage", "ritual"). */
  recap?: (t: T) => string | undefined;
  /** The Recap's horde line: a moment that changes the game without scoring ("the Dragon joins the play"). */
  note?: (t: T) => string | undefined;
  /** The Defense page: the beat as a row of boxes. `P(cap)` is the points box, if it scored. */
  row?: (t: T, P: (cap: string) => Box[]) => Row | undefined;
  /** The compact summary: the beat in a few words ("Graves raise 4 skeletons"). */
  label?: (t: T) => string | undefined;
}

/** Words for every kind of an encounter's tags: each kind has an entry, even an empty one (it shows its text). */
export type EncounterTagWords<T extends { ev: string }> = { [E in T['ev']]: TagWords<Extract<T, { ev: E }>> };

/** A hero's name from their class ("Warrior"). */
export const heroName = (c: Cls) => CLASS_INFO[c].name;
/** An enemy's name without "Goblin " ("Chieftain"). */
export const short = (name: string) => name.replace('Goblin ', '');
/** "s" unless it's one. */
export const s = (n: number) => (n === 1 ? '' : 's');
