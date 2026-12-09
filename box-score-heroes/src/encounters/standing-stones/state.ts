import type { Cls } from '../../content';

/** The Standing Stones' own fields on an enemy. (It has none: the ward's regrowth and Moonshot are countdowns, `fuse`.) */
export type StonesEnemy = object;

export type Side = 'party' | 'horde';

/**
 * The Standing Stones. sway: the challenger's progress toward a claim (0 to stonesSwayMax). holder: who holds the
 * Circle (null before the first claim, when both sides fill). ward: the briar ward's HP on the Circle (0: torn away).
 * work and applied: this play's damage on the stones (after the ward and the Guardian) and the Sway it has made so far.
 * worker: the hero who last worked the Sway (Gore goes after them). eclipse: the second half (the Circle pays double).
 * moonTarget: the hero the Moon Archer has drawn on. hordeFill: the horde's share of the Sway since the last claim
 * (a party claim with half or more of it is a snipe). The rest are for the final screen and the simulator.
 */
export interface StonesState {
  sway: number;
  holder: Side | null;
  ward: number;
  work: number;
  applied: number;
  worker?: Cls;
  eclipse: boolean;
  moonTarget?: Cls;
  hordeFill: number;
  claims: Record<Side, number>;
  /** Turns each side scored for holding the Circle. */
  held: Record<Side, number>;
  /** Points each side scored from the Circle (claims and holds). */
  pts: Record<Side, number>;
  /** The possession (0-based) of each claim, in order, and by whom. */
  log: { side: Side; at: number }[];
  snipes: number;
  moonshots: number;
  moonSpoiled: number;
  wardTorn: number;
  /** Sway the horde put in, by source. */
  chantFill: number;
  riteFill: number;
  kingFill: number;
  kingDownAt?: number;
  druidDownAt?: number;
  guardianDownAt?: number;
}
