/**
 * Random-play check: a refactor safety net beside the reference run (check:game).
 *   npm run check:random                     play the games and print the overall hash
 *   npm run check:random -- --base main      also play them on another commit (a git worktree) and compare
 *   npm run check:random -- --games 40       fewer games (default 160)
 *   npm run check:random -- --out FILE       write each game's hash to FILE (JSON)
 *
 * The reference run plays the bots' choices on fixed weeks. This plays what the bots never choose: random rosters
 * (8 weeks × the auto-draft modes), random tuning (about a quarter of the numbers moved by up to ±25%), a random
 * salt, and random calls each possession (a saved or suggested play, a play built from random moves, an Iso, or a
 * hold) on random targets with random picks. All three encounters, both difficulties.
 *
 * Each game is hashed from what the player would see: every frame, the possession summary's pages (Offense, Defense
 * and the compact one), the Recap and Every beat logs, and the game state after each possession. The dice are seeded,
 * so a run is the same every time: a pure refactor must give the same hashes as the commit before it.
 *
 * With --base, the script copies itself into a worktree of that commit (node_modules and public/data linked from
 * here) and runs there, so the commit being compared must have the same exports this script imports.
 */
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MOVES, TEMPLATES, isFinisher, planPlay, suggestedPlaybook, type Cls, type Play, type PlayStep } from '../src/content';
import {
  DEFAULT_TUNING,
  activeHeroes,
  autoDefense,
  beginLive,
  finishLive,
  halftimeAdjustment,
  holdPossession,
  isoPlay,
  liveStep,
  maxPicks,
  newGame,
  onField,
  playAvailable,
  startSecondHalf,
  type Difficulty,
  type Frame,
  type Game,
  type Tuning,
} from '../src/engine';
import { detailText, logEntry, recapText, type LogEntry } from '../src/log';
import { Compact, Defense, Offense, type SummaryReplay } from '../src/summary';
import { setWeek } from '../src/week';
import { buildWeek } from '../src/setup/buildWeek';
import { loadSeasonFile } from '../../../scripts/load-season';

const args = process.argv.slice(2);
const arg = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const GAMES = Number(arg('--games') ?? 160);
const BASE = arg('--base');
const OUT = arg('--out');

// ---------- Compare with another commit ----------

if (BASE) {
  const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  const rev = execFileSync('git', ['rev-parse', '--short', BASE], { encoding: 'utf8', cwd: root }).trim();
  const wt = join(tmpdir(), `nbarpg-random-play-${rev}`);
  if (!existsSync(wt)) {
    execFileSync('git', ['worktree', 'add', '--detach', wt, rev], { cwd: root, stdio: 'ignore' });
    symlinkSync(join(root, 'node_modules'), join(wt, 'node_modules'));
    mkdirSync(join(wt, 'public'), { recursive: true });
    if (!existsSync(join(wt, 'public/data'))) symlinkSync(join(root, 'public/data'), join(wt, 'public/data'));
  }
  const script = 'prototypes/play-calling/scripts/random-play.ts';
  copyFileSync(join(root, script), join(wt, script));
  // The virtual modules are needed to import the app's code; take this commit's copy if the base lacks them.
  for (const f of ['virtual-modules.mjs', 'virtual-hooks.mjs']) {
    const p = `prototypes/play-calling/scripts/${f}`;
    if (!existsSync(join(wt, p))) copyFileSync(join(root, p), join(wt, p));
  }
  const baseOut = join(wt, 'random-play-base.json');
  const hereOut = resolve(OUT ?? join(wt, 'random-play-here.json'));
  const run = (cwd: string, out: string) => {
    const r = spawnSync(
      'npx',
      [
        'tsx',
        '--tsconfig',
        'prototypes/play-calling/tsconfig.json',
        '--import',
        './prototypes/play-calling/scripts/virtual-modules.mjs',
        script,
        '--games',
        String(GAMES),
        '--out',
        out,
      ],
      { cwd, stdio: ['ignore', 'inherit', 'inherit'] },
    );
    if (r.status !== 0) {
      console.log(`The run in ${cwd} failed.`);
      process.exit(1);
    }
  };
  console.log(`Base ${rev}:`);
  run(wt, baseOut);
  console.log('This checkout:');
  run(root, hereOut);
  // Remove the copied script so the worktree stays clean for the next run.
  execFileSync('git', ['checkout', '--', '.'], { cwd: wt, stdio: 'ignore' });
  const a = JSON.parse(readFileSync(baseOut, 'utf8')) as Record<string, string>;
  const b = JSON.parse(readFileSync(hereOut, 'utf8')) as Record<string, string>;
  const diff = Object.keys(a).filter((k) => a[k] !== b[k]);
  if (diff.length) {
    console.log(`${diff.length} of ${Object.keys(a).length} games differ from ${rev}: ${diff.slice(0, 8).join(', ')}${diff.length > 8 ? ', …' : ''}`);
    console.log(`Look at one with: npm run check:random -- --games N --out FILE (the game's index is its number), or trace it.`);
    process.exit(1);
  }
  console.log(`All ${Object.keys(a).length} games match ${rev}. (Worktree kept at ${wt}; remove with git worktree remove --force ${wt}.)`);
  process.exit(0);
}

// ---------- The dice ----------

/** mulberry32: a small seeded generator, so every run makes the same choices. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rand = () => number;
const pick = <T>(r: Rand, xs: T[]): T => xs[Math.floor(r() * xs.length)];
function shuffle<T>(r: Rand, xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** About a quarter of the tuning's numbers moved by up to ±25% (whole numbers stay whole; 0s and 1s, often switches, stay). */
function randomTuning(r: Rand): Tuning {
  const t: Record<string, unknown> = { ...DEFAULT_TUNING };
  for (const [k, v] of Object.entries(DEFAULT_TUNING)) {
    if (typeof v !== 'number' || r() >= 0.25) continue;
    const f = 0.75 + r() * 0.5;
    if (Number.isInteger(v)) t[k] = v >= 2 ? Math.max(1, Math.round(v * f)) : v;
    else t[k] = Math.round(v * f * 100) / 100;
  }
  return t as unknown as Tuning;
}

// ---------- A random call ----------

/** A random legal play for the heroes still on the floor: 2–4 heroes, enablers then a finisher. */
function randomBuilt(r: Rand, g: Game): Play | null {
  const heroes = shuffle(
    r,
    activeHeroes(g).filter((h) => h.touches > 0),
  );
  if (!heroes.length) return null;
  const n = Math.min(heroes.length, 1 + Math.floor(r() * 4));
  const usable = (cls: Cls, fin: boolean) =>
    MOVES.filter((m) => {
      if (m.cls !== cls || isFinisher(m) !== fin) return false;
      const h = g.heroes[cls];
      if (m.kind === 'signature' && !h.dd) return false;
      if (m.kind === 'legendary' && !h.td) return false;
      return !((m.kind === 'signature' || m.kind === 'legendary') && h.usedSpecial.includes(m.id));
    });
  const steps: PlayStep[] = [];
  heroes.slice(0, n).forEach((h, i) => {
    const pool = usable(h.cls, i === n - 1);
    if (pool.length) steps.push({ cls: h.cls, move: pick(r, pool).id });
  });
  if (!steps.length || !isFinisher(MOVES.find((m) => m.id === steps[steps.length - 1].move)!)) return null;
  return { id: 'built', name: 'Your play', steps, tags: [] };
}

/** One possession: a random call, run the way the app runs a play (one live step at a time). */
function randomCall(r: Rand, g: Game, book: Play[]): { game: Game; frames: Frame[]; play: Play | null; call: string } {
  const roll = r();
  let play: Play | null = null;
  if (roll < 0.35) play = pick(r, book.filter((p) => playAvailable(g, p).ok).concat([null as unknown as Play])) ?? null;
  else if (roll < 0.5) play = pick(r, TEMPLATES.filter((p) => playAvailable(g, p).ok).concat([null as unknown as Play])) ?? null;
  else if (roll < 0.9) play = randomBuilt(r, g);
  else if (roll < 0.97) {
    const isos = activeHeroes(g)
      .map((h) => isoPlay(h.cls))
      .filter((p) => playAvailable(g, p).ok);
    play = isos.length ? pick(r, isos) : null;
  }
  if (play && !playAvailable(g, play).ok) play = null;
  const field = onField(g);
  if (!play || !field.length) {
    const res = holdPossession(g, autoDefense(g, new Set()));
    return { ...res, play: null, call: 'held the ball' };
  }
  const primary = pick(r, field).id;
  let l = beginLive(g, play.id);
  play.steps.forEach((st, i) => {
    const fin = i === play!.steps.length - 1;
    const m = MOVES.find((x) => x.id === st.move)!;
    let picks: string[] | undefined;
    if (fin) {
      const k = maxPicks(m, l.ctx.carry);
      if (k > 1)
        picks = shuffle(
          r,
          onField(l.ctx.g).map((e) => e.id),
        ).slice(0, 1 + Math.floor(r() * k));
    }
    const target = r() < 0.8 ? primary : pick(r, onField(l.ctx.g).length ? onField(l.ctx.g) : field).id;
    l = liveStep(l, st, fin ? (picks?.[0] ?? target) : target, picks);
  });
  const res = finishLive(l, autoDefense(g, new Set(play.steps.map((s) => s.cls))));
  return { ...res, play, call: `${play.name} on ${primary}` };
}

// ---------- One game, hashed ----------

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function playGame(r: Rand, g0: Game, book: Play[]): { hash: string; final: string; possessions: number } {
  let g = g0;
  const h = createHash('sha256');
  const log: LogEntry[] = [];
  let guard = 0;
  while (g.phase !== 'final') {
    if (++guard > 60) throw new Error('the game did not end');
    if (g.phase === 'halftime') {
      const adj = halftimeAdjustment(g, book);
      h.update(JSON.stringify(adj));
      g = startSecondHalf(g, adj);
      continue;
    }
    const before = g;
    const res = randomCall(r, g, book);
    g = res.game;
    const replay: SummaryReplay = { frames: res.frames, play: res.play, before, after: g, possession: before.possession };
    log.push(logEntry(before.possession + 1, res.call, 0, res.frames, g));
    for (const f of res.frames) seen.add(f.tag.ev);
    for (const f of res.frames)
      h.update(JSON.stringify([f.phase, f.side, f.kind, f.pts, f.actor, f.target, f.step, f.text, f.result, f.stop, f.roles, f.call, f.tag]));
    for (const page of [Offense, Defense, Compact]) h.update(text(renderToStaticMarkup(createElement(page, { r: replay }))));
    const state: Record<string, unknown> = { ...g };
    delete state.tuning;
    h.update(JSON.stringify(state));
  }
  const m = { game: g, final: true, playbook: book.map((p) => p.name) };
  h.update(recapText(log, m));
  h.update(detailText(log, m));
  return { hash: h.digest('hex').slice(0, 16), final: `${g.score.party}-${g.score.horde}`, possessions: log.length };
}

// ---------- The run ----------

const season = loadSeasonFile('2025-26');
const { formView } = await import('../../../src/data/form');
const { autoDraft } = await import('../../../src/app/autoDraft');
const { smartPicks, suggestHeroes } = await import('../src/setup/picks');
const ENCOUNTERS = ['goblin-horde', 'crypt', 'dragon-lair'] as const;
const MODES = ['balance', 'offense', 'defense', 'flexibility'] as const;
const weeks = season.weeks.filter((x) => x.gameIds.length > 0).slice(0, 8);

const seen = new Set<string>();
const started = Date.now();
const hashes: Record<string, string> = {};
const all = createHash('sha256');
for (let i = 0; i < GAMES; i++) {
  const r = rng(0x9e3779b9 ^ (i * 2654435761));
  const enc = ENCOUNTERS[i % ENCOUNTERS.length];
  const d: Difficulty = r() < 0.5 ? 'normal' : 'hard';
  const w = pick(r, weeks);
  const mode = pick(r, [...MODES]);
  const view = formView(season, w.index);
  const dr = autoDraft(view, w, mode);
  if (!dr) continue;
  const a = suggestHeroes(view, season, w.index, [...Object.values(dr.slots), ...dr.reserves]);
  setWeek(buildWeek(season, w.index, a, smartPicks(season, w.index, a, undefined, enc), enc));
  const book = suggestedPlaybook(enc).map((id) => planPlay(id)!);
  const salt = Math.floor(r() * 0x100000000);
  const key = `${i} ${enc}/${d}/w${w.index}-${mode}`;
  let out: string;
  try {
    const res = playGame(r, newGame(randomTuning(r), d, salt), book);
    out = `${res.hash} ${res.final} (${res.possessions})`;
  } catch (e) {
    // A crash is part of the result: the base must crash the same way.
    out = `error: ${(e as Error).message}`;
  }
  hashes[key] = out;
  all.update(`${key} ${out}\n`);
}
const errors = Object.values(hashes).filter((x) => x.startsWith('error')).length;
const secs = ((Date.now() - started) / 1000).toFixed(1);
console.log(`${Object.keys(hashes).length} random games, hash ${all.digest('hex').slice(0, 16)}${errors ? `, ${errors} ended in an error` : ''} (${secs} s).`);
console.log(`Tag kinds seen: ${seen.size} (${[...seen].sort().join(', ')}).`);
if (OUT) writeFileSync(OUT, JSON.stringify(hashes, null, 1) + '\n');
