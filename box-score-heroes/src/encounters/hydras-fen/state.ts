import type { Cls } from '../../content';

/**
 * The Hydra's Fen's own fields on an enemy. searKill: the hit that just took this head down was fire or Pierce (set by
 * the hit that kills it, read by its takedown). regrowHp: a stump's regrown heads' HP each. grownBy: where a grown head
 * came from (the Hydra's body, or an unseared stump), for its name and card line.
 */
export interface HydraEnemy {
  searKill?: boolean;
  regrowHp?: number;
  grownBy?: 'body' | 'stump';
}

/**
 * The Hydra's Fen. seared: stumps seared shut and not torn open again (each strips a scale from the Heart). tearer: the
 * tender who tears a seared stump open on this enemy turn (marked when the horde calls its play). cutter: the hero who
 * last cut a head (Hydra Strike goes after them). base: a head's HP and hit, for regrown heads from a torn-open stump.
 * slain: the Heart is pierced (the heroes win). The rest are for the final screen and the simulator.
 */
export interface HydraState {
  seared: number;
  tearer?: string;
  cutter?: Cls;
  base: { hp: number; damage: number };
  slain: boolean;
  /** Heads that regrew at halftime from stumps left unseared. */
  halftimeRegrew: number;
  venomPts: number;
  sweepPts: number;
  /** Heads cut, and how many of them by fire or Pierce (seared at once). */
  cuts: number;
  searedCuts: number;
  /** Stumps seared after the cut, stumps that regrew, stumps torn open, heads grown from stumps. */
  stumpsSeared: number;
  regrew: number;
  torn: number;
  grown: number;
  /** Heads the body grew on its own, every enemy turn. */
  bodyGrown: number;
  /** The most heads standing at once. */
  headsMax: number;
  sweeps: number;
  /** Hits on a stump that couldn't sear it (no fire, no Pierce). */
  fizzled?: number;
  heartDownAt?: number;
  tailDownAt?: number;
}
