import type { Cls } from '../../content';

/**
 * The Dragon's Lair's heist. meter: the noise so far (the dragon wakes at sleepMax). loot: gold the party holds (kept
 * only by winning or slaying the dragon); stolen: gold the Wyrmling got back to the hoard; fury: Fire Breath's bonus
 * from the gold held right now. finisher: the hero who finished the last play (snares and vents spring on
 * them). bite: a Mimic revealed this step bites back.
 */
export interface LairState {
  meter: number;
  /** Bodies the first half left on the floor (a kobold 1, a guardian 2): the Gorger's size. */
  meals?: number;
  /** For the simulator: the Gorger's HP when it rose, the possession (0-based) it went down on, its swallows, lunges broken, heroes cut out. */
  gorger?: { size: number; downAt?: number; swallows: number; breaks: number; cuts: number };
  max: number;
  awake: boolean;
  /** The possession the dragon woke on (undefined while it sleeps). */
  wokeAt?: number;
  ambushed: boolean;
  loot: number;
  stolen: number;
  opened: number;
  fury: number;
  slain: boolean;
  finisher?: Cls;
  bite?: Cls;
  /** Gold kept at the final buzzer (set when the game ends). */
  kept?: number;
  /** What woke the dragon: a hit while it slept, or the meter filling. */
  wokeBy?: 'ambush' | 'noise';
  /** This possession's noise by source (shown after the party's play, then cleared). */
  noiseTurn?: Record<string, { n: number; pts: number; want?: number }>;
  /** The game's noise by source. */
  noiseBy?: Record<string, number>;
}
