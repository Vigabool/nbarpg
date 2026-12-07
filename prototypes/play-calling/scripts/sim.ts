/**
 * Plays the prototype's Goblin Raid with simple bots and prints the numbers the concept doc asks for.
 * Run: npx tsx prototypes/play-calling/scripts/sim.ts
 * A cold night for one hero on the sample week: OFFNIGHT=wizard (with or without ENC=crypt).
 * Rosters a player might build (set up as the app does: auto-draft, its heroes, Smart pick) for the first N weeks:
 * ROSTERS=6 npx tsx …/sim.ts, each on SALTS dice seeds, in parallel (default 4; JOBS=1 for one process; SALTS=1 for the old one-seed numbers, ASSIGN=suggest
 * to re-deal the heroes with Suggest as the scripts did before Dec 6, 2026)
 * (SEASON=2026-27 for that season's weeks; 2025-26 by default)
 */
import { PLANS, TEMPLATES, planPlay, suggestedPlaybook, type BotPath, type Play } from '../src/content';
import {
  BOT,
  DEFAULT_TUNING,
  activeHeroes,
  autoDefense,
  bestCall,
  buildCall,
  holdPossession,
  isoPlay,
  halftimeAdjustment,
  newGame,
  onField,
  playAvailable,
  project,
  quietly,
  runPossession,
  startSecondHalf,
  type Defense,
  type Difficulty,
  type Game,
} from '../src/engine';
// BOT='{"seeHorde":false}' turns parts of the bots' play scoring off (see BOT in the engine).
Object.assign(BOT, JSON.parse(process.env.BOT ?? '{}'));
import { CLASSES } from '../src/content';

const isoOrHold = { iso: 0, hold: 0 };
// STRATEGY=<plan id> (see PLANS in content.ts): both bots commit to that plan's playbook (the expert can still fall back on an Iso).
const plan = process.env.STRATEGY ? PLANS.find((p) => p.id === process.env.STRATEGY) : undefined;
if (process.env.STRATEGY && !plan) throw new Error(`No plan ${process.env.STRATEGY}`);
// PLAYBOOK=a,b,c,d tries a playbook that isn't a plan yet.
const custom = process.env.PLAYBOOK?.split(',');
const book: Play[] = (custom ?? plan?.playbook ?? suggestedPlaybook(process.env.ENC)).map((id) => planPlay(id)!);
// The bots' path in the Crypt: the plan's, or BOTPATH=break|lich.
const path = (process.env.BOTPATH as BotPath | undefined) ?? plan?.path;
/** The expert bot's book: every saved play (or the plan's), plus each hero's Iso. */
const fullBook: Play[] = [...(plan || custom ? book : TEMPLATES), ...CLASSES.map(isoPlay)];

/** Defense is the count of heroes off the ball: there is nothing to choose. */
function bestDefense(g: Game, play: Play, target: string): Defense {
  void target;
  return autoDefense(g, new Set(play.steps.map((s) => s.cls)));
}

/** The dice salt for the games `play` starts (the built rosters play several; the sample week plays 0). */
let salt = 0;

/** A game without copying the state into frames nobody reads (quietly, in the engine). */
function play(difficulty: Difficulty, bot: 'smart' | 'naive' | 'expert' | 'builder', seed: number) {
  return quietly(() => playLoud(difficulty, bot, seed));
}

function playLoud(difficulty: Difficulty, bot: 'smart' | 'naive' | 'expert' | 'builder', seed: number) {
  let g: Game = newGame({ ...DEFAULT_TUNING, ...JSON.parse(process.env.TUNE ?? '{}') }, difficulty, salt);
  let rnd = seed;
  const rand = () => (rnd = (rnd * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
  const gaps: number[] = [];
  const bestIds: string[] = [];
  let breachAt = -1;
  while (g.phase !== 'final') {
    if (g.phase === 'halftime') {
      g = startSecondHalf(g, halftimeAdjustment(g, book));
      continue;
    }
    if (bot === 'builder') {
      // The builder bot designs each play from the heroes' moves; the library seeds its search.
      const b = buildCall(g, TEMPLATES, path);
      g = b
        ? runPossession(g, b.play, b.targetId, autoDefense(g, new Set(b.play.steps.map((s) => s.cls)))).game
        : holdPossession(g, autoDefense(g, new Set())).game;
      if (g.siege?.gate.breached && breachAt < 0) breachAt = g.possession;
      continue;
    }
    const avail = (bot === 'expert' ? fullBook : book).filter((p) => playAvailable(g, p).ok);
    // Fall back to any two-step basic play when the book is exhausted.
    const pool = avail.length ? avail : [];
    let choice: { play: Play; target: string } | null = null;
    const all = pool.flatMap((p) => onField(g).map((e) => ({ p, pr: project(g, p, e.id) })));
    if (all.length) {
      const vals = all.map((x) => x.pr.value).sort((a, b) => b - a);
      const mean = vals.reduce((s, v) => s + v, 0) / vals.length;
      gaps.push(vals[0] - mean);
      const best = bestCall(g, pool, path)!;
      bestIds.push(best.playId);
      if (bot !== 'naive') choice = { play: pool.find((p) => p.id === best.playId)!, target: best.targetId };
      else {
        const x = all[Math.floor(rand() * all.length)];
        choice = { play: x.p, target: x.pr.targetId };
      }
    }
    if (!choice) {
      // Nothing in the book can run: the best Iso, or hold the ball.
      const isos = activeHeroes(g)
        .map((h) => isoPlay(h.cls))
        .filter((p) => playAvailable(g, p).ok);
      const best = isos.length ? bestCall(g, isos, path) : null;
      if (best) choice = { play: isos.find((p) => p.id === best.playId)!, target: best.targetId };
      else {
        isoOrHold.hold++;
        g = holdPossession(g, autoDefense(g, new Set())).game;
        continue;
      }
      isoOrHold.iso++;
    }
    const inPlay = new Set(choice.play.steps.map((s) => s.cls));
    const defense = bot === 'expert' ? bestDefense(g, choice.play, choice.target) : autoDefense(g, inPlay);
    g = runPossession(g, choice.play, choice.target, defense).game;
    if (g.siege?.gate.breached && breachAt < 0) breachAt = g.possession;
  }
  let changes = 0;
  for (let i = 1; i < bestIds.length; i++) if (bestIds[i] !== bestIds[i - 1]) changes++;
  return {
    party: g.score.party,
    horde: g.score.horde,
    breachAt,
    gap: gaps.reduce((s, x) => s + x, 0) / Math.max(1, gaps.length),
    changes: changes / Math.max(1, bestIds.length - 1),
    possessions: g.possession,
    stats: g.stats,
    ritual: g.crypt?.ritual ?? { phase: 'ritual', scored: 0 },
    lair: g.lair,
    gold: g.lair?.kept ?? 0,
  };
}

if (process.env.ROSTERS) {
  // Rosters a player might build (autoSetup: auto-drafted under the cap, the heroes as the app sets them, Smart-picked
  // games) for the first weeks of 2025-26. Each is played by the expert and smart bots on SALTS seeds.
  const { loadSeasonFile } = await import('../../../scripts/load-season');
  const { formView } = await import('../../../src/data/form');
  const { autoDraft } = await import('../../../src/app/autoDraft');
  const { autoAssign } = await import('../../../src/app/autoAssign');
  const { smartGames } = await import('../../../src/app/smartPick');
  const { newGame: newSave } = await import('../../../src/app/game');
  const { buildWeek } = await import('../src/setup/buildWeek');
  const { pickWeightsFor } = await import('../src/setup/picks');
  const { autoSetup } = await import('../src/setup/auto');
  // SALTS=4 (the default): each roster plays that many dice seeds; the ± is the standard error across seeds (see seeds.ts).
  const { SALTS, saltOf, seedError, runSeeds } = await import('./seeds');
  const bySeed = { normal: [[], []], hard: [[], []] } as Record<Difficulty, number[][]>;
  for (const d of ['normal', 'hard'] as Difficulty[]) bySeed[d] = [new Array<number>(SALTS).fill(0), new Array<number>(SALTS).fill(0)];
  type WeekData = import('../src/week').WeekData;
  // PICKW='{"touch":1.5}' tries other pick weights.
  const pw = process.env.PICKW ? { ...pickWeightsFor(process.env.ENC ?? 'goblin-raid'), ...JSON.parse(process.env.PICKW) } : undefined;
  // PICKS=main uses the main game's energy-based Suggest and Smart pick, for comparison.
  const mainPicks = process.env.PICKS === 'main';
  const modes = (process.env.MODES ?? 'balance').split(',') as ('offense' | 'defense' | 'balance' | 'flexibility')[];
  const { setWeek } = await import('../src/week');
  const season = process.env.SEASON ?? '2025-26';
  const full = loadSeasonFile(season);
  const weeks = full.weeks.filter((w) => w.gameIds.length > 0).slice(0, Number(process.env.ROSTERS) || 6);
  const rows: string[] = [];
  const totals = { normal: [0, 0, 0], hard: [0, 0, 0] } as Record<Difficulty, number[]>;
  const touchTotals: number[] = [];
  const enc = process.env.ENC ?? 'goblin-raid';
  const rosters: { w: number; mode: string; week: WeekData; touches: number }[] = [];
  for (const w of weeks)
    for (const mode of modes) {
      let week: WeekData;
      if (mainPicks) {
        const view = formView(full, w.index);
        const d = autoDraft(view, w, mode);
        if (!d) continue;
        const save = { ...newSave(season, w.index), roster: [...Object.values(d.slots), ...d.reserves], encounter: enc };
        save.assignments = autoAssign(save, view);
        save.gamePicks = smartGames(save, view);
        week = buildWeek(full, w.index, save.assignments, save.gamePicks, enc);
      } else {
        const set = autoSetup(full, w.index, mode, enc, { assign: process.env.ASSIGN === 'suggest' ? 'suggest' : 'app', pickWeights: pw });
        if (!set) continue;
        week = set.week;
      }
      const tuning = { ...DEFAULT_TUNING, ...JSON.parse(process.env.TUNE ?? '{}') };
      const touches = week.heroes.reduce((s2, h) => s2 + (h.out ? 0 : Math.max(2, Math.round(h.trueUsage / tuning.usagePerTouch))), 0);
      touchTotals.push(touches);
      rosters.push({ w: w.index, mode, week, touches });
    }
  const games = rosters.length;
  const DIFFS: Difficulty[] = ['normal', 'hard'];
  /** What the report reads from a game: JSON-safe, so a seed shard can send it back. */
  const brief = (r: ReturnType<typeof play>) => ({ party: r.party, horde: r.horde, hordeStats: r.stats.horde, partyStats: r.stats.party, ritual: r.ritual });
  // The seeds run in parallel (JOBS processes, one per core by default; see seeds.ts).
  const records = await runSeeds((seed) =>
    rosters.flatMap((r, ri) => {
      setWeek(r.week);
      return DIFFS.map((difficulty) => {
        salt = saltOf(seed);
        return { ri, seed, difficulty, e: brief(play(difficulty, 'expert', 1)), sm: brief(play(difficulty, 'smart', 1)) };
      });
    }),
  );
  records.sort((a, b) => a.ri - b.ri || a.seed - b.seed || DIFFS.indexOf(a.difficulty) - DIFFS.indexOf(b.difficulty));
  for (const { ri, seed, difficulty, e, sm } of records) {
    const r = rosters[ri];
    bySeed[difficulty][0][seed] += e.party - e.horde;
    bySeed[difficulty][1][seed] += sm.party - sm.horde;
    if (process.env.DEBUG)
      console.log(
        `  ${difficulty} expert horde ${JSON.stringify(e.hordeStats)} ritual ${JSON.stringify(e.ritual)} party ${JSON.stringify(e.partyStats)} | smart horde ${JSON.stringify(sm.hordeStats)} ritual ${sm.ritual.phase}`,
      );
    totals[difficulty][0] += e.party - e.horde;
    totals[difficulty][1] += sm.party - sm.horde;
    totals[difficulty][2] += e.party > e.horde ? 1 : 0;
    rows.push(
      `week ${r.w} ${r.mode} ${difficulty}${SALTS > 1 ? ` seed ${seed}` : ''}: expert ${e.party}-${e.horde}, smart ${sm.party}-${sm.horde} · touches ${r.touches} · heroes ${r.week.heroes.map((h) => `${h.cls[0]}:${h.tier}`).join(' ')}`,
    );
  }
  if (process.env.VERBOSE) console.log(rows.join('\n'));
  const sorted = [...touchTotals].sort((a, b) => a - b);
  console.log(`touches a game: median ${sorted[Math.floor(sorted.length / 2)]}, range ${sorted[0]}–${sorted[sorted.length - 1]} (${games} rosters)`);
  for (const difficulty of ['normal', 'hard'] as Difficulty[]) {
    const [e, sm, wins] = totals[difficulty];
    const n = games * SALTS;
    const err = (i: number) => seedError(bySeed[difficulty][i].map((x) => x / games));
    console.log(
      `${difficulty}: expert wins ${wins}/${n}, average margin expert ${(e / n).toFixed(1)}${err(0)}, smart ${(sm / n).toFixed(1)}${err(1)}${SALTS > 1 ? ` (${SALTS} seeds)` : ''}`,
    );
  }
  process.exit(0);
}

// ENC=crypt plays the sample week as that encounter (the same heroes and games, that encounter's horde).
if (process.env.ENC && process.env.ENC !== 'goblin-raid') {
  const { loadSeasonFile } = await import('../../../scripts/load-season');
  const { sampleWeek } = await import('../src/setup/buildWeek');
  const { setWeek } = await import('../src/week');
  setWeek(sampleWeek(loadSeasonFile('2025-26'), process.env.ENC));
}
// OFFNIGHT=wizard (or any class): that hero has a cold night: Cold tier, 60% of the usage (fewer touches), no special.
if (process.env.OFFNIGHT) {
  const { getWeek, setWeek } = await import('../src/week');
  const w = structuredClone(getWeek());
  for (const h of w.heroes)
    if (h.cls === process.env.OFFNIGHT) {
      h.tier = 'cold';
      h.trueUsage = Math.round(h.trueUsage * 0.6 * 10) / 10;
      h.doubleDouble = false;
      h.tripleDouble = false;
    }
  setWeek(w);
}

for (const difficulty of ['normal', 'hard'] as Difficulty[]) {
  const expert = play(difficulty, 'expert', 1);
  console.log(`${difficulty} expert (every saved play and Iso, best defense): ${expert.party}-${expert.horde} breach@${expert.breachAt}`);
  console.log('  party', JSON.stringify(expert.stats.party), 'horde', JSON.stringify(expert.stats.horde));
  console.log('  heroes', JSON.stringify(Object.fromEntries(Object.entries(expert.stats.heroes).map(([k, v]) => [k, `${v.pts}p ${v.touches}t ${v.stops}s`]))));
  const builder = play(difficulty, 'builder', 1);
  console.log(
    `${difficulty} builder (designs each play from the moves): ${builder.party}-${builder.horde} breach@${builder.breachAt} possessions ${builder.possessions}`,
  );
  const smart = play(difficulty, 'smart', 1);
  console.log(
    `${difficulty} smart: ${smart.party}-${smart.horde} breach@${smart.breachAt} possessions ${smart.possessions} best-play change rate ${(smart.changes * 100).toFixed(0)}% avg gap ${smart.gap.toFixed(1)}`,
  );
  console.log('  party', JSON.stringify(smart.stats.party), 'horde', JSON.stringify(smart.stats.horde));
  if (smart.lair) console.log('  lair', JSON.stringify(smart.lair), 'gold', smart.gold, '| expert lair', JSON.stringify(expert.lair));
  console.log('  heroes', JSON.stringify(Object.fromEntries(Object.entries(smart.stats.heroes).map(([k, v]) => [k, `${v.pts}p ${v.touches}t ${v.stops}s`]))));
  const naive = Array.from({ length: 40 }, (_, i) => play(difficulty, 'naive', i + 7));
  const wins = naive.filter((r) => r.party > r.horde).length;
  const close = naive.filter((r) => Math.abs(r.party - r.horde) <= 5).length;
  const avg = (f: (r: (typeof naive)[number]) => number) => (naive.reduce((s, r) => s + f(r), 0) / naive.length).toFixed(1);
  console.log('  iso/hold so far', JSON.stringify(isoOrHold));
  console.log(
    `${difficulty} random bot x40: wins ${wins}, close ${close}, avg ${avg((r) => r.party)}-${avg((r) => r.horde)}, breach ${naive.filter((r) => r.breachAt >= 0).length}/40`,
  );
}
