/**
 * Searches four-play playbooks: every combination of the templates, played by the smart bot (its four plays,
 * auto defense, an Iso when the book runs dry) on the sample week, then the best on built rosters.
 * Run: ENC=crypt npx tsx prototypes/play-calling/scripts/books.ts   (TOP=30 books go on to the rosters; ROSTERS=8 weeks)
 * SEASON=2026-27 builds the rosters from that season's weeks (the live one); the sample week is always 2025-26.
 * SALTS=4 (default) plays each built roster on that many dice seeds and prints a ± (standard error across seeds) after
 * each margin; the seeds run in parallel (JOBS, one process per core). SALTS=1 for a quick sweep on one core. ASSIGN=suggest re-deals the heroes with Suggest (the scripts' way until Dec 6, 2026).
 * Prints each book's margins and where its points come from, to find distinct plans that work.
 */
import { CLASSES, REFERENCE_PLAYS, TEMPLATES, planPlay, type BotPath, type Play } from '../src/content';
import {
  BOT,
  DEFAULT_TUNING,
  activeHeroes,
  autoDefense,
  bestCall,
  buildCall,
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
// BOT='{"seeHorde":false}' turns parts of the bots' play scoring off (see BOT in the engine).
Object.assign(BOT, JSON.parse(process.env.BOT ?? '{}'));
import { loadSeasonFile } from '../../../scripts/load-season';
import { sampleWeek } from '../src/setup/buildWeek';
import { setWeek, FIXED_WEEK, type WeekData } from '../src/week';

const ENC = process.env.ENC ?? 'goblin-horde';
const sampleSeason = loadSeasonFile('2025-26');
// The built rosters' season. The tuning targets were set on 2025-26; read other seasons' margins as a check, not a target.
const full = process.env.SEASON ? loadSeasonFile(process.env.SEASON) : sampleSeason;

/** The possession each game's army routed on (the Goblin Raid), for the report. */
const routAt = new WeakMap<Game, number>();
function playGame(book: Play[], difficulty: Difficulty, salt = 0): Game {
  let g = newGame({ ...DEFAULT_TUNING, ...JSON.parse(process.env.TUNE ?? '{}') }, difficulty, salt);
  let routedOn = 0;
  while (g.phase !== 'final') {
    if (!routedOn && g.siege?.routed) routedOn = g.possession;
    if (g.phase === 'halftime') {
      g = startSecondHalf(g, halftimeAdjustment(g, book));
      continue;
    }
    // BUILDER=1: the builder bot designs each play from the heroes' moves (the library seeds its search; SEEDS=book uses the book).
    if (process.env.BUILDER) {
      const built = buildCall(g, process.env.SEEDS === 'book' ? book : TEMPLATES, process.env.BOTPATH as BotPath | undefined);
      g = built
        ? runPossession(g, built.play, built.targetId, autoDefense(g, new Set(built.play.steps.map((s) => s.cls)))).game
        : holdPossession(g, autoDefense(g, new Set())).game;
      continue;
    }
    let pool = book.filter((p) => playAvailable(g, p).ok);
    if (!pool.length)
      pool = activeHeroes(g)
        .map((h) => isoPlay(h.cls))
        .filter((p) => playAvailable(g, p).ok);
    const best = pool.length ? bestCall(g, pool, process.env.BOTPATH as BotPath | undefined) : null;
    if (!best) {
      g = holdPossession(g, autoDefense(g, new Set())).game;
      continue;
    }
    const play = pool.find((p) => p.id === best.playId)!;
    g = runPossession(g, play, best.targetId, autoDefense(g, new Set(play.steps.map((s) => s.cls)))).game;
  }
  if (!routedOn && g.siege?.routed) routedOn = g.possession;
  if (routedOn) routAt.set(g, routedOn);
  return g;
}

function combos<T>(xs: T[], k: number): T[][] {
  if (k === 0) return [[]];
  return xs.flatMap((x, i) => combos(xs.slice(i + 1), k - 1).map((c) => [x, ...c]));
}

const byId = (id: string) => planPlay(id)!;
const sample = ENC === 'goblin-horde' ? FIXED_WEEK : sampleWeek(sampleSeason, ENC);
setWeek(sample);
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
const childTop = process.env.TOPBOOKS ? (JSON.parse(process.env.TOPBOOKS) as string[][]) : null;
const scored = (childTop ? [] : books).map((b) => {
  const n = playGame(b, 'normal');
  const h = playGame(b, 'hard');
  return { b, sample: n.score.party - n.score.horde + h.score.party - h.score.horde };
});
scored.sort((a, b) => b.sample - a.sample);
const top = childTop ? childTop.map((ids) => ({ b: ids.map(byId), sample: 0 })) : scored.slice(0, Number(process.env.TOP ?? 30));

// Built rosters: the same weeks and drafts as sim.ts ROSTERS (balance, offense, defense, flexibility), set up as the app does.
const { builtRosters } = await import('../src/setup/auto');
const weeks: WeekData[] = builtRosters(full, ENC, {
  weeks: Number(process.env.ROSTERS ?? 8),
  assign: process.env.ASSIGN === 'suggest' ? 'suggest' : 'app',
}).map((s) => s.week);

// SALTS=4 (the default) plays each built roster with that many dice seeds (seed 0 first, so SALTS=1 gives the old
// one-seed numbers). One seed's 32-roster average moves by up to about 11 points with the dice; the ± after each
// margin is the standard error across seeds (dice only: the rosters are fixed).
// The seeds run in parallel (JOBS processes, one per core by default; see seeds.ts).
const { SALTS, saltOf, seedError, runSeeds } = await import('./seeds');

/** What the report reads from a finished game: small and JSON-safe, so a seed shard can send it back. */
function summary(g: Game) {
  const lair = g.lair;
  return {
    score: g.score,
    possession: g.possession,
    mercy: !!g.mercy,
    heroes: Object.fromEntries(Object.entries(g.stats.heroes).map(([k, v]) => [k, v.pts])),
    party: { stops: g.stats.party.stops, takedowns: g.stats.party.takedowns },
    horde: g.stats.horde as Record<string, number>,
    siege: g.siege ? { routed: !!g.siege.routed, breached: !!g.siege.gate.breached, routedOn: routAt.get(g) } : undefined,
    broken: g.crypt?.ritual.phase === 'broken',
    lair: lair
      ? { awake: lair.awake, wokeAt: lair.wokeAt, wokeBy: lair.wokeBy, slain: !!lair.slain, opened: lair.opened, kept: lair.kept, gorger: lair.gorger }
      : undefined,
  };
}
const records = await runSeeds(
  (seed) =>
    weeks.flatMap((w, wi) => {
      setWeek(w);
      return top.map((t, bi) => ({
        bi,
        wi,
        seed,
        gn: summary(playGame(t.b, 'normal', saltOf(seed))),
        gh: summary(playGame(t.b, 'hard', saltOf(seed))),
      }));
    }),
  { TOPBOOKS: JSON.stringify(top.map((t) => t.b.map((p) => p.id))) },
);
const runs = weeks.flatMap((_, wi) => Array.from({ length: SALTS }, (_, seed) => ({ wi, seed })));
for (const [bi, t] of top.entries()) {
  const mine = records.filter((r) => r.bi === bi).sort((a, b) => a.wi - b.wi || a.seed - b.seed);
  const nBy = new Array<number>(SALTS).fill(0);
  const hBy = new Array<number>(SALTS).fill(0);
  let n = 0;
  let h = 0;
  let nw = 0;
  const pts: Record<string, number> = {};
  const horde: Record<string, number> = {};
  let stops = 0;
  let close = 0;
  let broke = 0;
  let breach = 0;
  let tk = 0;
  // Hard games that end early with the horde destroyed, and the possession they end on.
  let destroyed = 0;
  let destroyedAt = 0;
  // Hard games where the army routed, and the possession it routed on.
  let routs = 0;
  let routsAt = 0;
  // The Dragon's Lair (both difficulties): woke, when, slain, chests opened, gold kept.
  let woke = 0;
  let ambush = 0;
  let slainAt = 0;
  let slainHard = 0;
  let wokeAt = 0;
  let slain = 0;
  let opened = 0;
  let kept = 0;
  // The Gorger (both difficulties): how big it rose, how often it went down and when, swallows, lunges broken, cut-outs.
  const gor = { n: 0, size: 0, down: 0, downAt: 0, swallows: 0, breaks: 0, cuts: 0 };
  for (const { seed, gn, gh } of mine) {
    n += gn.score.party - gn.score.horde;
    h += gh.score.party - gh.score.horde;
    nBy[seed] += (gn.score.party - gn.score.horde) / weeks.length;
    hBy[seed] += (gh.score.party - gh.score.horde) / weeks.length;
    nw += gn.score.party > gn.score.horde ? 1 : 0;
    for (const [k, v] of Object.entries(gn.heroes)) pts[k] = (pts[k] ?? 0) + v;
    stops += gn.party.stops;
    tk += gn.party.takedowns;
    // The Crypt: the ritual broken. The Goblin Raid: the army routed (and, separately, the gate breached).
    broke += (gn.siege ? +gn.siege.routed : +gn.broken) + (gh.siege ? +gh.siege.routed : +gh.broken);
    breach += +!!gn.siege?.breached + +!!gh.siege?.breached;
    if (gh.siege?.routedOn) {
      routs += 1;
      routsAt += gh.siege.routedOn;
    }
    for (const x of [gn, gh])
      if (x.lair) {
        if (x.lair.awake) {
          woke += 1;
          wokeAt += (x.lair.wokeAt ?? 0) + 1;
          ambush += +(x.lair.wokeBy === 'ambush');
        }
        slain += +!!x.lair.slain;
        if (x.lair.slain) slainAt += x.possession;
        if (x.lair.slain && x === gh) slainHard += 1;
        opened += x.lair.opened;
        kept += x.lair.kept ?? 0;
        const q = x.lair.gorger;
        if (q) {
          gor.n += 1;
          gor.size += q.size;
          gor.swallows += q.swallows;
          gor.breaks += q.breaks;
          gor.cuts += q.cuts;
          if (q.downAt !== undefined) {
            gor.down += 1;
            gor.downAt += q.downAt + 1;
          }
        }
      }
    if (gh.mercy) {
      destroyed += 1;
      destroyedAt += gh.possession;
    }
    close += (Math.abs(gn.score.party - gn.score.horde) <= 8 ? 1 : 0) + (Math.abs(gh.score.party - gh.score.horde) <= 8 ? 1 : 0);
    for (const [k, v] of Object.entries(gn.horde)) horde[k] = (horde[k] ?? 0) + v;
  }
  const per = (x: number) => (x / runs.length).toFixed(1);
  const both = (x: number) => (x / (2 * runs.length)).toFixed(1);
  const lairLine =
    ENC === 'dragon-lair'
      ? ` | woke ${Math.round((woke / (2 * runs.length)) * 100)}%${woke ? ` at P${(wokeAt / woke).toFixed(1)}, ${ambush} by ambush` : ''} slain ${Math.round((slain / (2 * runs.length)) * 100)}%${slain ? ` (hard ${Math.round((slainHard / runs.length) * 100)}%) at P${(slainAt / slain).toFixed(1)}` : ''} chests ${both(opened)} gold kept ${both(kept)}${gor.n ? ` | gorger ${(gor.size / gor.n).toFixed(0)} HP, down ${Math.round((gor.down / gor.n) * 100)}%${gor.down ? ` at P${(gor.downAt / gor.down).toFixed(1)}` : ''}, swallows ${(gor.swallows / gor.n).toFixed(1)}, breaks ${(gor.breaks / gor.n).toFixed(1)}, cut out ${(gor.cuts / gor.n).toFixed(1)}` : ''}`
      : '';
  console.log(
    `${t.b.map((p) => p.id).join(',')} | sample ${t.sample} | built normal ${per(n)}${seedError(nBy)} (${nw}/${runs.length}) hard ${per(h)}${seedError(hBy)} | stops ${per(stops)} | takedown pts ${per(tk)} | close ${Math.round((close / (2 * runs.length)) * 100)}%${lairLine} | ${ENC === 'crypt' ? 'broke' : 'routed'} ${Math.round((broke / (2 * runs.length)) * 100)}%${ENC === 'crypt' ? '' : ` breached ${Math.round((breach / (2 * runs.length)) * 100)}%`} ${routs ? ` | hard rout at P${(routsAt / routs).toFixed(1)}` : ''} | destroyed (hard) ${Math.round((destroyed / runs.length) * 100)}%${destroyed ? ` at P${(destroyedAt / destroyed).toFixed(1)}` : ''} | heroes ${Object.entries(
      pts,
    )
      .map(([k, v]) => `${k.slice(0, 2)}:${per(v)}`)
      .join(' ')} | horde ${Object.entries(horde)
      .map(([k, v]) => `${k}:${per(v)}`)
      .join(' ')}`,
  );
}
