/**
 * Searches four-play playbooks: every combination of the templates, played by the smart bot (its four plays,
 * auto defense, an Iso when the book runs dry) on the sample week, then the best on built rosters.
 * Run: ENC=crypt npx tsx prototypes/play-calling/scripts/books.ts   (TOP=30 books go on to the rosters; ROSTERS=8 weeks)
 * SEASON=2026-27 builds the rosters from that season's weeks (the live one); the sample week is always 2025-26.
 * SALTS=4 (default) plays each built roster on that many dice seeds and prints a ± (standard error across seeds) after
 * each margin; the seeds run in parallel (JOBS, one process per core). SALTS=1 for a quick sweep on one core. ASSIGN=suggest re-deals the heroes with Suggest (the scripts' way until Dec 6, 2026).
 * Prints each book's margins and where its points come from, to find distinct plans that work.
 *
 * The bot: BOTKIND=smart (default, the tuning reference) | builder (Coach's Call; BUILDER=1 still works) | player
 * (the builder played like a person; PLAYER='{"temperature":…}'). See bots.ts. SEEDS=book seeds the builder with the book.
 * OFFNIGHT=wizard (or any class, or star: the hero with the most usage) gives that hero a cold night on every roster.
 *
 * Paired comparisons: BASE_TUNE, BASE_BOT, BASE_BOTKIND, BASE_BOTPATH, BASE_PLAYER, BASE_OFFNIGHT or BASE_BOOKS (one
 * book, or one per book) also play the same rosters and dice with that setting and print the difference game by game,
 * with its own ± (paired: far smaller than either side's). Works at SALTS=1 too.
 *
 * JSON_OUT=file writes the results as JSON (each book's margins, close games, the bottom 10%, every game's margin);
 * report.ts and the tracker read it. Results are cached by the settings and the code they ran on
 * (prototypes/play-calling/.sim-cache, NOCACHE=1 to skip), so a baseline is only ever played once.
 */
import { CLASSES, REFERENCE_PLAYS, TEMPLATES, planPlay, type BotPath, type Play } from '../src/content';
import { BOT, type Game } from '../src/engine';
// BOT='{"seeHorde":false}' turns parts of the bots' play scoring off (see BOT in the engine).
Object.assign(BOT, JSON.parse(process.env.BOT ?? '{}'));
import { loadSeasonFile } from '../../../scripts/load-season';
import { sampleWeek } from '../src/setup/buildWeek';
import type { WeekData } from '../src/week';
import { botKindFromEnv, playGame, type BotSpec } from './bots';
import { encounterFromEnv, offNight, pairedDiff, runCached, spawnSelf, summarize, type BookResult, type Results } from './results';

const ENC = encounterFromEnv();
const KIND = botKindFromEnv();
const PATH = process.env.BOTPATH as BotPath | undefined;
const sampleSeason = loadSeasonFile('2025-26');
// The built rosters' season. The tuning targets were set on 2025-26; read other seasons' margins as a check, not a target.
const full = process.env.SEASON ? loadSeasonFile(process.env.SEASON) : sampleSeason;

const spec = (book: Play[]): BotSpec => ({ kind: KIND, book, path: PATH, seedWithBook: process.env.SEEDS === 'book' });

function combos<T>(xs: T[], k: number): T[][] {
  if (k === 0) return [[]];
  return xs.flatMap((x, i) => combos(xs.slice(i + 1), k - 1).map((c) => [x, ...c]));
}

const byId = (id: string) => {
  const p = planPlay(id);
  if (!p) throw new Error(`No play ${id}`);
  return p;
};

const { SALTS, saltOf, runSeeds } = await import('./seeds');

const results: Results = await runCached('books', async () => {
  const sample = sampleWeek(sampleSeason, ENC);
  const sampleNight = offNight(sample);
  // EXCLUDE=critical-taunt leaves plays out; BENCH=warrior,rogue keeps those heroes off the ball (they only defend).
  const exclude = (process.env.EXCLUDE ?? '').split(',');
  const bench = (process.env.BENCH ?? '').split(',');
  const books = process.env.BOOKS
    ? process.env.BOOKS.split(';').map((b) => b.split(',').map(byId))
    : combos(
        [...TEMPLATES, ...REFERENCE_PLAYS].filter((t) => !exclude.includes(t.id) && !t.steps.some((s) => bench.includes(s.cls))),
        4,
      ).filter((b) => CLASSES.every((c) => bench.includes(c) || b.some((p) => p.steps.some((s) => s.cls === c))));
  // A seed shard (seeds.ts runSeeds) gets the parent's finalists in TOPBOOKS and skips the sample-week screening.
  const childTop = process.env.TOPBOOKS ? (JSON.parse(process.env.TOPBOOKS) as { ids: string[]; sample: number }[]) : null;
  const scored = (childTop ? [] : books).map((b) => {
    const n = playGame(spec(b), sampleNight, 'normal').game;
    const h = playGame(spec(b), sampleNight, 'hard').game;
    return { b, sample: n.score.party - n.score.horde + h.score.party - h.score.horde };
  });
  scored.sort((a, b) => b.sample - a.sample);
  const top = childTop ? childTop.map((t) => ({ b: t.ids.map(byId), sample: t.sample })) : scored.slice(0, Number(process.env.TOP ?? 30));

  // Built rosters: the same weeks and drafts as sim.ts ROSTERS (balance, offense, defense, flexibility), set up as the app does.
  const { builtRosters } = await import('../src/setup/auto');
  const weeks: WeekData[] = builtRosters(full, ENC, {
    weeks: Number(process.env.ROSTERS ?? 8),
    assign: process.env.ASSIGN === 'suggest' ? 'suggest' : 'app',
  }).map((s) => offNight(s.week));

  // SALTS=4 (the default) plays each built roster with that many dice seeds (seed 0 first, so SALTS=1 gives the old
  // one-seed numbers). One seed's 32-roster average moves by up to about 11 points with the dice; the ± after each
  // margin is the standard error across seeds (dice only: the rosters are fixed).
  const records = await runSeeds(
    (seed) =>
      weeks.flatMap((w, wi) => {
        return top.map((t, bi) => ({
          bi,
          wi,
          seed,
          gn: brief(playGame(spec(t.b), w, 'normal', saltOf(seed))),
          gh: brief(playGame(spec(t.b), w, 'hard', saltOf(seed))),
        }));
      }),
    { TOPBOOKS: JSON.stringify(top.map((t) => ({ ids: t.b.map((p) => p.id), sample: t.sample }))) },
  );
  const out: BookResult[] = top.map((t, bi) =>
    summarize(
      ENC,
      t.b.map((p) => p.id),
      t.sample,
      records.filter((r) => r.bi === bi).sort((a, b) => a.wi - b.wi || a.seed - b.seed),
      weeks.length,
      SALTS,
    ),
  );
  return {
    version: 1,
    encounter: ENC,
    bot: KIND,
    path: PATH ?? null,
    tune: JSON.parse(process.env.TUNE ?? '{}'),
    botWeights: JSON.parse(process.env.BOT ?? '{}'),
    player: KIND === 'player' ? JSON.parse(process.env.PLAYER ?? '{}') : null,
    offNight: process.env.OFFNIGHT ?? null,
    season: process.env.SEASON ?? '2025-26',
    rosters: weeks.length,
    salts: SALTS,
    books: out,
  };
});

/** What the report reads from a finished game: small and JSON-safe, so a seed shard can send it back. */
function brief({ game: g, routedOn }: { game: Game; routedOn: number }) {
  const lair = g.lair;
  return {
    score: g.score,
    possession: g.possession,
    mercy: !!g.mercy,
    heroes: Object.fromEntries(Object.entries(g.stats.heroes).map(([k, v]) => [k, v.pts])),
    party: { stops: g.stats.party.stops, takedowns: g.stats.party.takedowns },
    horde: g.stats.horde as Record<string, number>,
    siege: g.siege ? { routed: !!g.siege.routed, breached: !!g.siege.gate.breached, routedOn: routedOn || undefined } : undefined,
    broken: g.crypt?.ritual.phase === 'broken',
    lair: lair
      ? { awake: lair.awake, wokeAt: lair.wokeAt, wokeBy: lair.wokeBy, slain: !!lair.slain, opened: lair.opened, kept: lair.kept, gorger: lair.gorger }
      : undefined,
  };
}

if (!process.env.QUIET) for (const b of results.books) console.log(b.line);

// Paired comparisons: the same rosters and dice with the base setting.
const BASE_KEYS = ['TUNE', 'BOT', 'BOTKIND', 'BOTPATH', 'PLAYER', 'OFFNIGHT', 'BOOKS'];
if (BASE_KEYS.some((k) => process.env[`BASE_${k}`] !== undefined)) {
  const env: Record<string, string | undefined> = { BOOKS: results.books.map((b) => b.ids.join(',')).join(';') };
  for (const k of BASE_KEYS) if (process.env[`BASE_${k}`] !== undefined) env[k] = process.env[`BASE_${k}`];
  if (env.BOTKIND) env.BUILDER = env.PLAYER_BOT = undefined;
  const base = await spawnSelf(env);
  const label = BASE_KEYS.filter((k) => process.env[`BASE_${k}`] !== undefined)
    .map((k) => `${k} ${process.env[k] ?? '(default)'} vs ${process.env[`BASE_${k}`] || '(default)'}`)
    .join(', ');
  console.log(`\nPaired, ${label} (same rosters and dice; ± is the paired standard error):`);
  results.books.forEach((b, i) => {
    const bb = base.books.length === 1 ? base.books[0] : base.books[i];
    const d = pairedDiff(b.games, bb.games);
    console.log(
      `${b.ids.join(',')}${bb.ids.join(',') !== b.ids.join(',') ? ` vs ${bb.ids.join(',')}` : ''} | normal ${sign(d.normal.mean)} ±${d.normal.err.toFixed(1)} hard ${sign(d.hard.mean)} ±${d.hard.err.toFixed(1)} | (${b.normal.mean.toFixed(1)} / ${b.hard.mean.toFixed(1)} vs ${bb.normal.mean.toFixed(1)} / ${bb.hard.mean.toFixed(1)}, ${d.n} games)`,
    );
  });
  results.paired = { label, base };
}

if (process.env.JSON_OUT) {
  const { writeFileSync } = await import('node:fs');
  writeFileSync(process.env.JSON_OUT, JSON.stringify(results));
}

function sign(x: number) {
  return `${x >= 0 ? '+' : ''}${x.toFixed(1)}`;
}
