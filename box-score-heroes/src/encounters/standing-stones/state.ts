import type { Cls } from '../../content';

/** The Standing Stones' own field on an enemy: which of the five stones it is (0 = your end, 4 = the horde's; 2 is the Great Stone). */
export interface StonesEnemy {
  stone?: number;
}

export type Side = 'party' | 'horde';

/**
 * The Standing Stones: five stones in a row, the heroes' end on the left and the horde's on the right (the scoreboard's
 * way round). owner: who holds each (null: nobody yet). sway: each stone's progress toward a claim by whoever challenges
 * it (a stone nobody holds fills for both sides). ward: the briar ward's HP (it soaks your attacks on any stone). work and
 * applied: this play's damage on each stone (after the ward and the Guardian) and the Sway it has made so far. worker: the
 * hero who last worked a stone (Gore goes after them). eclipse: the second half (the Great Stone pays double). moonTarget:
 * the hero the Moon Archer has drawn on. hordeFill: the horde's share of each stone's Sway since its last claim (a party
 * claim with half or more of it is a snipe). The rest are for the final screen and the simulator.
 */
export interface StonesState {
  owner: (Side | null)[];
  sway: number[];
  work: number[];
  applied: number[];
  hordeFill: number[];
  ward: number;
  worker?: Cls;
  /** The most Sway one step has made this possession: the hero who made it is the worker (a little area chip doesn't take it). */
  workMax: number;
  eclipse: boolean;
  moonTarget?: Cls;
  claims: Record<Side, number>;
  /** Stone-turns each side scored for holding (a turn holding two stones counts two). */
  held: Record<Side, number>;
  /** Points each side scored from the stones (claims and holds). */
  pts: Record<Side, number>;
  /** Points the horde scored from the Host's march (its chanters in the ring), apart from the stones. */
  march: number;
  /** The possession (0-based) of each claim, in order, by whom, and which stone. */
  log: { side: Side; at: number; stone: number }[];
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
