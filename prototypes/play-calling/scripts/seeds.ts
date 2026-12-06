/**
 * Dice seeds for the simulators' built rosters. A game's dice come from its week, encounter and difficulty, and the
 * `salt` newGame takes; with one salt, the 32-roster average moves by up to about 11 points on another seed (the Crypt,
 * Dec 6, 2026: 12.1 to 23.5 on Normal over 8 seeds). So each roster plays SALTS seeds (default 4), seed 0 first:
 * SALTS=1 gives the old one-seed numbers.
 */
export const SALTS = Math.max(1, Number(process.env.SALTS ?? 4));

/** The salt for seed i (seed 0 is the game's own dice, as the reference run and the app's Practice game use). */
export const saltOf = (i: number) => (i * 0x9e3779b1) >>> 0;

/**
 * The standard error of an average across seeds, as " ±x.x": the dice's share of the uncertainty (the rosters are the
 * same on every seed). `bySeed` holds the average for each seed. Empty with one seed.
 */
export function seedError(bySeed: number[]): string {
  const n = bySeed.length;
  if (n < 2) return '';
  const mean = bySeed.reduce((s, x) => s + x, 0) / n;
  const sd = Math.sqrt(bySeed.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1));
  return ` ±${(sd / Math.sqrt(n)).toFixed(1)}`;
}
