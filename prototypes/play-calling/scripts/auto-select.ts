/**
 * The auto-select check: how the rosters a player gets by tapping through (auto-draft in each mode, the heroes,
 * Smart pick; `autoSetup`) play, by draft mode and encounter, with the encounters' suggested books.
 *   npx tsx prototypes/play-calling/scripts/auto-select.ts            each mode's margins, Normal / Hard
 *   … DW='{"touch":1}' PW='{"tier":2}'                                 try other draft or pick weights
 *   … BASE_DW='{…}' BASE_PW='{…}'                                       also play these and print the paired difference
 *   … ASSIGN=suggest                                                   re-deal the heroes with Suggest (as for a roster built by hand)
 *   … BASE_ASSIGN=suggest                                              the app's heroes against Suggest's
 *   … BOT=builder                                                      the builder bot (Coach's Call) instead of the smart bot
 *   … --check                                                          exit 1 if a mode falls more than LIMIT (5) behind the best
 * WEEKS (16) weeks of SEASON (2025-26) × MODES × ENCS, on SALTS seeds (default 2 here; seeds.ts), in parallel.
 * The difference is paired: the same weeks, encounters and dice, so its ± is far smaller than either side's.
 */
import { TEMPLATES, planPlay, suggestedPlaybook, type Play } from '../src/content';
import {
  activeHeroes,
  autoDefense,
  bestCall,
  buildCall,
  DEFAULT_TUNING,
  halftimeAdjustment,
  holdPossession,
  isoPlay,
  newGame,
  playAvailable,
  runPossession,
  startSecondHalf,
  type Difficulty,
  type Game,
} from '../src/engine';
import { loadSeasonFile } from '../../../scripts/load-season';
import { builtRosters, DRAFT_MODE_IDS, DRAFT_WEIGHTS, type AutoSetupOptions } from '../src/setup/auto';
import { pickWeightsFor } from '../src/setup/picks';
import { setWeek } from '../src/week';

process.env.SALTS ??= '2';
const { SALTS, saltOf, runSeeds } = await import('./seeds');

const BOT = process.env.BOT === 'builder' ? 'builder' : 'smart';
/** A game without copying the state into frames nobody reads (quietly, in the engine). */
function play(book: Play[], d: Difficulty, salt: number) {
  return quietly(() => playLoud(book, d, salt));
}

function playLoud(book: Play[], d: Difficulty, salt: number): Game {
  let g = newGame(DEFAULT_TUNING, d, salt);
  while (g.phase !== 'final') {
    if (g.phase === 'halftime') {
      g = startSecondHalf(g, halftimeAdjustment(g, book));
      continue;
    }
    if (BOT === 'builder') {
      const b = buildCall(g, TEMPLATES);
      g = b
        ? runPossession(g, b.play, b.targetId, autoDefense(g, new Set(b.play.steps.map((s) => s.cls)))).game
        : holdPossession(g, autoDefense(g, new Set())).game;
      continue;
    }
    let pool = book.filter((p) => playAvailable(g, p).ok);
    if (!pool.length)
      pool = activeHeroes(g)
        .map((h) => isoPlay(h.cls))
        .filter((p) => playAvailable(g, p).ok);
    const best = pool.length ? bestCall(g, pool) : null;
    if (!best) {
      g = holdPossession(g, autoDefense(g, new Set())).game;
      continue;
    }
    const p = pool.find((x) => x.id === best.playId)!;
    g = runPossession(g, p, best.targetId, autoDefense(g, new Set(p.steps.map((s) => s.cls)))).game;
  }
  return g;
}

const full = loadSeasonFile(process.env.SEASON ?? '2025-26');
const WEEKS = Number(process.env.WEEKS ?? 16);
const MODES = (process.env.MODES?.split(',') ?? DRAFT_MODE_IDS) as typeof DRAFT_MODE_IDS;
const ENCS = process.env.ENCS?.split(',') ?? ['goblin-raid', 'crypt', 'dragon-lair'];
const DIFFS: Difficulty[] = ['normal', 'hard'];
const json = (k: string) => (process.env[k] ? JSON.parse(process.env[k]!) : undefined);
/**
 * A setting to play: draft weights over DRAFT_WEIGHTS (Suggest heroes uses them too), pick weights over the
 * encounter's (undefined: the defaults), and how the heroes are set ('suggest': re-deal every roster with Suggest, as
 * for a roster built by hand).
 */
const variant =
  (dw: object | undefined, pw: object | undefined, assign: string | undefined) =>
  (enc: string): AutoSetupOptions => ({
    draftWeights: dw ? { ...DRAFT_WEIGHTS, ...dw } : undefined,
    pickWeights: pw ? { ...pickWeightsFor(enc), ...pw } : undefined,
    assign: assign === 'suggest' ? 'suggest' : 'app',
  });
const sides = [{ name: 'test', opts: variant(json('DW'), json('PW'), process.env.ASSIGN) }];
if (['BASE_DW', 'BASE_PW', 'BASE_ASSIGN'].some((k) => process.env[k]))
  sides.push({ name: 'base', opts: variant(json('BASE_DW'), json('BASE_PW'), process.env.BASE_ASSIGN ?? process.env.ASSIGN) });

const rosters = sides.flatMap((s) =>
  ENCS.flatMap((enc) =>
    MODES.flatMap((mode) => builtRosters(full, enc, { weeks: WEEKS, modes: [mode], ...s.opts(enc) }).map((r) => ({ side: s.name, enc, mode, r }))),
  ),
);

const records = await runSeeds((seed) =>
  rosters.flatMap(({ side, enc, mode, r }, i) => {
    setWeek(r.week);
    const book = suggestedPlaybook(enc).map((id) => planPlay(id)!);
    return DIFFS.map((d) => {
      const g = play(book, d, saltOf(seed));
      return { i, side, enc, mode, wi: r.weekIndex, seed, d, margin: g.score.party - g.score.horde, touches: r.week.heroes.reduce((t, h) => t + h.touches, 0) };
    });
  }),
);

type Rec = (typeof records)[number];
const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);
const se = (xs: number[]) => {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, xs.length - 1) / Math.max(1, xs.length));
};
const f = (x: number) => `${x >= 0 ? '+' : ''}${x.toFixed(1)}`;
const of = (side: string, pred: (r: Rec) => boolean) => records.filter((r) => r.side === side && pred(r));
const key = (r: Rec) => `${r.enc}|${r.mode}|${r.wi}|${r.seed}|${r.d}`;
const baseBy = new Map(of('base', () => true).map((r) => [key(r), r.margin]));

console.log(
  `${BOT} bot · ${WEEKS} weeks × ${ENCS.length} encounters × ${SALTS} seeds${process.env.DW ? ` · DW ${process.env.DW}` : ''}${process.env.PW ? ` · PW ${process.env.PW}` : ''}`,
);
const overall: Record<string, number> = {};
for (const mode of MODES) {
  const cells = ENCS.map((enc) => {
    const [n, h] = DIFFS.map((d) => mean(of('test', (r) => r.mode === mode && r.enc === enc && r.d === d).map((r) => r.margin)));
    return `${enc.slice(0, 6)} ${f(n)} / ${f(h)}`;
  });
  const [n, h] = DIFFS.map((d) => mean(of('test', (r) => r.mode === mode && r.d === d).map((r) => r.margin)));
  overall[mode] = (n + h) / 2;
  const t = mean(of('test', (r) => r.mode === mode).map((r) => r.touches));
  let diff = '';
  if (baseBy.size) {
    const ds = DIFFS.map((d) => of('test', (r) => r.mode === mode && r.d === d).map((r) => r.margin - baseBy.get(key(r))!));
    diff = ` | vs base ${f(mean(ds[0]))} ±${se(ds[0]).toFixed(1)} / ${f(mean(ds[1]))} ±${se(ds[1]).toFixed(1)}`;
  }
  console.log(`${mode.padEnd(11)} ${f(n)} / ${f(h)} · touches ${t.toFixed(1)} | ${cells.join(' | ')}${diff}`);
}
if (baseBy.size) {
  const ds = DIFFS.map((d) => of('test', (r) => r.d === d).map((r) => r.margin - baseBy.get(key(r))!));
  console.log(`all modes vs base: ${f(mean(ds[0]))} ±${se(ds[0]).toFixed(1)} / ${f(mean(ds[1]))} ±${se(ds[1]).toFixed(1)}`);
}
const best = Math.max(...Object.values(overall));
const LIMIT = Number(process.env.LIMIT ?? 5);
const behind = Object.entries(overall).filter(([, v]) => best - v > LIMIT);
console.log(`spread between modes (average of Normal and Hard): ${(best - Math.min(...Object.values(overall))).toFixed(1)}`);
if (process.argv.includes('--check')) {
  if (behind.length) {
    console.log(`FAIL: ${behind.map(([m, v]) => `${m} is ${(best - v).toFixed(1)} behind the best`).join(', ')} (limit ${LIMIT}).`);
    process.exit(1);
  }
  console.log(`OK: every draft mode is within ${LIMIT} of the best.`);
}
