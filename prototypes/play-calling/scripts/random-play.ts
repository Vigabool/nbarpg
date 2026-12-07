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
 * With --base, the script copies itself (and play.ts and random-calls.ts) into a worktree of that commit (node_modules and public/data linked from
 * here) and runs there, so the commit being compared must have the same exports this script imports.
 */
import { createHash } from 'node:crypto';
import { canonical, legacyState, legacyTag } from './state-view';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ENCOUNTERS, planPlay, suggestedPlaybook, type Play } from '../src/content';
import { newGame, type Difficulty, type Game, type Tuning } from '../src/engine';
import { pick, randomCall, randomTuning, rng, type Rand } from './random-calls';
import { playOut } from './play';
import { detailText, logEntry, recapText, type LogEntry } from '../src/log';
import { Compact, Defense, Offense, type SummaryReplay } from '../src/summary';
import * as weekModule from '../src/week';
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
  // The helpers are part of the check: always this commit's copy (they import only the game's rules).
  for (const f of ['play.ts', 'random-calls.ts'])
    copyFileSync(join(root, `prototypes/play-calling/scripts/${f}`), join(wt, `prototypes/play-calling/scripts/${f}`));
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
  execFileSync('git', ['clean', '-fdq', 'prototypes/play-calling/scripts'], { cwd: wt, stdio: 'ignore' });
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

// ---------- One game, hashed ----------

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function playGame(r: Rand, g0: Game, book: Play[]): { hash: string; final: string; possessions: number } {
  const h = createHash('sha256');
  const log: LogEntry[] = [];
  const g = playOut(g0, book, (g) => randomCall(r, g, book), {
    halftime: (adj) => h.update(JSON.stringify(adj)),
    possession: (res, before) => {
      const g = res.game;
      const replay: SummaryReplay = { frames: res.frames, play: res.play, before, after: g, possession: before.possession };
      log.push(logEntry(before.possession + 1, res.call, 0, res.frames, g));
      for (const f of res.frames) seen.add(f.tag.ev);
      for (const f of res.frames)
        h.update(JSON.stringify([f.phase, f.side, f.kind, f.pts, f.actor, f.target, f.step, f.text, f.result, f.stop, f.roles, f.call, legacyTag(f.tag)]));
      for (const page of [Offense, Defense, Compact]) h.update(text(renderToStaticMarkup(createElement(page, { r: replay }))));
      const state = legacyState(g);
      delete state.tuning;
      // Game.log (removed Dec 7) was written and never shown: left out, so --base matches a commit that still has it.
      delete state.log;
      h.update(canonical(state));
    },
  });
  const m = { game: g, final: true, playbook: book.map((p) => p.name) };
  h.update(recapText(log, m));
  h.update(detailText(log, m));
  return { hash: h.digest('hex').slice(0, 16), final: `${g.score.party}-${g.score.horde}`, possessions: log.length };
}

// ---------- The run ----------

/**
 * A new game of `week`. --base may run this script on a commit from before `newGame` took the week (Dec 7, 2026),
 * where the week was module state set with `setWeek`.
 */
function startGame(week: weekModule.WeekData, tuning: Tuning, d: Difficulty, salt: number): Game {
  const setWeek = (weekModule as { setWeek?: (w: weekModule.WeekData) => void }).setWeek;
  if (!setWeek) return newGame(week, tuning, d, salt);
  setWeek(week);
  return (newGame as unknown as (t: Tuning, d: Difficulty, s: number) => Game)(tuning, d, salt);
}

const season = loadSeasonFile('2025-26');
const { autoSetup } = await import('../src/setup/auto');
const MODES = ['balance', 'offense', 'defense', 'flexibility'] as const;
const weeks = season.weeks.filter((x) => x.gameIds.length > 0).slice(0, 8);

// The key names the Raid by its recorded id (renamed 'goblin-raid' on Dec 7). Kept here, not in state-view.ts:
// --base copies this script into the base commit, whose state-view.ts may predate a mapping.
const legacyEncounter = (id: string) => (id === 'goblin-raid' ? 'goblin-horde' : id);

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
  const set = autoSetup(season, w.index, mode, enc);
  if (!set) continue;
  const book = suggestedPlaybook(enc).map((id) => planPlay(id)!);
  const salt = Math.floor(r() * 0x100000000);
  const key = `${i} ${legacyEncounter(enc)}/${d}/w${w.index}-${mode}`;
  let out: string;
  try {
    const res = playGame(r, startGame(set.week, randomTuning(r), d, salt), book);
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
