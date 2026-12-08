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

/**
 * Plays the seeds in parallel: JOBS processes (default: one per core, at most SALTS), each a copy of the running
 * script with SHARD=i/JOBS, playing the seeds s with s % JOBS === i. `run(seed)` plays one seed and returns plain
 * records (JSON-safe); the caller gets every seed's records back in seed order, the same as playing them in turn.
 * In a child (SHARD set) this prints the records and exits. JOBS=1 plays them here, one after another.
 * `childEnv` passes what the children need that the parent worked out (books.ts: the books to play).
 */
export async function runSeeds<T>(run: (seed: number) => T[], childEnv: Record<string, string> = {}): Promise<T[]> {
  const seeds = Array.from({ length: SALTS }, (_, i) => i);
  const shard = process.env.SHARD?.match(/^(\d+)\/(\d+)$/);
  if (shard) {
    const [i, n] = [Number(shard[1]), Number(shard[2])];
    const out = seeds.filter((s) => s % n === i).map((s) => [s, run(s)]);
    process.stdout.write(`${MARK}${JSON.stringify(out)}\n`);
    process.exit(0);
  }
  const { availableParallelism } = await import('node:os');
  const jobs = Math.max(1, Math.min(SALTS, Number(process.env.JOBS ?? availableParallelism())));
  if (jobs === 1) return seeds.flatMap(run);
  const { spawn } = await import('node:child_process');
  const parts = await Promise.all(
    Array.from(
      { length: jobs },
      (_, i) =>
        new Promise<[number, T[]][]>((resolve, reject) => {
          const child = spawn(process.execPath, [...process.execArgv, ...process.argv.slice(1)], {
            env: { ...process.env, ...childEnv, SHARD: `${i}/${jobs}` },
            stdio: ['ignore', 'pipe', 'inherit'],
          });
          let text = '';
          child.stdout.on('data', (d) => (text += d));
          child.on('error', reject);
          child.on('close', (code) => {
            const line = text.split('\n').find((l) => l.startsWith(MARK));
            if (code !== 0 || !line) reject(new Error(`seed shard ${i}/${jobs} failed (exit ${code})`));
            else resolve(JSON.parse(line.slice(MARK.length)));
          });
        }),
    ),
  );
  const bySeed = new Map(parts.flat());
  return seeds.flatMap((s) => bySeed.get(s)!);
}
const MARK = '@@seeds ';
