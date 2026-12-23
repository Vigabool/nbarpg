// What a game pays on the Road Trip. Tallies only: nothing spends them yet. Kept as data so tuning them is a data change.

export const REWARDS = {
  goldWin: 6,
  goldLoss: 2,
  goldRivalryWin: 6,
  ppRivalryWin: 2,
  /** A win by at least this many points earns the second star. */
  bigWin: 10,
  /** Pickup Games pay this share of the Headliner's gold and Progression Points, rounded up. */
  pickupShare: 0.5,
};

export interface Outcome {
  won: boolean;
  /** Heroes' points minus the horde's. */
  margin: number;
  /** No hero was taken down. Stands in for each encounter's own objective until those have checks. */
  clean: boolean;
}

/** Stars: a win, a win by 10 or more, and the objective (for now, a clean sheet: no hero taken down), the last two only on a win. */
export function starsFor(o: Outcome): number {
  if (!o.won) return 0;
  return 1 + (o.margin >= REWARDS.bigWin ? 1 : 0) + (o.clean ? 1 : 0);
}

export function payFor(o: Outcome, opts: { rivalry: boolean; pickup: boolean }): { stars: number; gold: number; pp: number } {
  const stars = starsFor(o);
  let gold = o.won ? REWARDS.goldWin : REWARDS.goldLoss;
  let pp = stars;
  if (o.won && opts.rivalry && !opts.pickup) {
    gold += REWARDS.goldRivalryWin;
    pp += REWARDS.ppRivalryWin;
  }
  if (opts.pickup) {
    gold = Math.ceil(gold * REWARDS.pickupShare);
    pp = Math.ceil(pp * REWARDS.pickupShare);
  }
  return { stars, gold, pp };
}
