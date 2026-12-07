/**
 * The simulators' results as data: books.ts's per-book summary (and its old one-line text), paired differences, the
 * results cache, and running books.ts again with other settings. report.ts and the tracker (tools/tracker/make.mjs)
 * read the JSON this makes.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { spawn } from 'node:child_process';
import { isEncounter, type Encounter } from '../src/content';
import type { WeekData } from '../src/week';

const ROOT = new URL('../../../', import.meta.url).pathname;

/** The encounter from ENC (default the Goblin Raid; its old id goblin-horde still works). */
export function encounterFromEnv(env = process.env.ENC): Encounter {
  const id = !env || env === 'goblin-horde' ? 'goblin-raid' : env;
  if (!isEncounter(id)) throw new Error(`ENC=${env}: no such encounter`);
  return id;
}

/**
 * OFFNIGHT=wizard (or any class, or star: the hero with the most usage): that hero has a cold night: Cold tier, 60%
 * of the usage (fewer touches), no special. As sim.ts's OFFNIGHT, but on any week.
 */
export function offNight(w: WeekData, who = process.env.OFFNIGHT): WeekData {
  if (!who) return w;
  const out = structuredClone(w);
  const playing = out.heroes.filter((h) => !h.out);
  const h = who === 'star' ? [...playing].sort((a, b) => b.trueUsage - a.trueUsage)[0] : out.heroes.find((x) => x.cls === who);
  if (!h) throw new Error(`OFFNIGHT=${who}: no such hero`);
  h.tier = 'cold';
  h.trueUsage = Math.round(h.trueUsage * 0.6 * 10) / 10;
  h.doubleDouble = false;
  h.tripleDouble = false;
  return out;
}

/** One game's margin (heroes minus horde) on each difficulty: [roster, seed, Normal, Hard]. */
export type GameMargin = [number, number, number, number];

export interface Side {
  /** Average margin. */
  mean: number;
  /** Standard error across seeds (0 with one seed). */
  err: number;
  wins: number;
  /** Share of games lost (0–1). */
  loss: number;
  /** The bottom 10% of margins: the 10th percentile. */
  p10: number;
  n: number;
}

export interface BookResult {
  ids: string[];
  sample: number;
  normal: Side;
  hard: Side;
  /** Share of games within 8 points, both difficulties. */
  close: number;
  /** Average points a Normal game by hero class (the first two letters, as the text line). */
  heroes: Record<string, number>;
  /** The old one-line report. */
  line: string;
  games: GameMargin[];
}

export interface Results {
  version: 1;
  encounter: Encounter;
  bot: string;
  path: string | null;
  tune: Record<string, unknown>;
  botWeights: Record<string, unknown>;
  player: Record<string, unknown> | null;
  offNight: string | null;
  season: string;
  rosters: number;
  salts: number;
  books: BookResult[];
  /** With BASE_* settings: the base run, game for game. */
  paired?: { label: string; base: Results };
}

const pct = (xs: number[], q: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0;
};

function side(margins: number[], bySeed: number[]): Side {
  const n = margins.length;
  const mean = margins.reduce((s, x) => s + x, 0) / Math.max(1, n);
  let err = 0;
  if (bySeed.length > 1) {
    const m = bySeed.reduce((s, x) => s + x, 0) / bySeed.length;
    err = Math.sqrt(bySeed.reduce((s, x) => s + (x - m) ** 2, 0) / (bySeed.length - 1)) / Math.sqrt(bySeed.length);
  }
  return {
    mean,
    err,
    wins: margins.filter((x) => x > 0).length,
    loss: margins.filter((x) => x < 0).length / Math.max(1, n),
    p10: pct(margins, 0.1),
    n,
  };
}

/** A finished game as books.ts's seed shards send it back. */
export interface Brief {
  score: { party: number; horde: number };
  possession: number;
  mercy: boolean;
  heroes: Record<string, number>;
  party: { stops: number; takedowns: number };
  horde: Record<string, number>;
  siege?: { routed: boolean; breached: boolean; routedOn?: number };
  broken: boolean;
  lair?: {
    awake: boolean;
    wokeAt?: number;
    wokeBy?: string;
    slain: boolean;
    opened: number;
    kept?: number;
    gorger?: { size: number; swallows: number; breaks: number; cuts: number; downAt?: number };
  };
}

/** One book's games (sorted by roster, then seed) as a result and the text line books.ts has always printed. */
export function summarize(
  enc: Encounter,
  ids: string[],
  sample: number,
  mine: { wi: number; seed: number; gn: Brief; gh: Brief }[],
  rosters: number,
  salts: number,
): BookResult {
  const nBy = new Array<number>(salts).fill(0);
  const hBy = new Array<number>(salts).fill(0);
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
  const games: GameMargin[] = [];
  for (const { wi, seed, gn, gh } of mine) {
    const mn = gn.score.party - gn.score.horde;
    const mh = gh.score.party - gh.score.horde;
    games.push([wi, seed, mn, mh]);
    nBy[seed] += mn / rosters;
    hBy[seed] += mh / rosters;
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
    close += (Math.abs(mn) <= 8 ? 1 : 0) + (Math.abs(mh) <= 8 ? 1 : 0);
    for (const [k, v] of Object.entries(gn.horde)) horde[k] = (horde[k] ?? 0) + v;
  }
  const runs = mine.length;
  const normal = side(
    games.map((g) => g[2]),
    nBy,
  );
  const hard = side(
    games.map((g) => g[3]),
    hBy,
  );
  const per = (x: number) => (x / runs).toFixed(1);
  const both = (x: number) => (x / (2 * runs)).toFixed(1);
  const err = (s: Side) => (salts > 1 ? ` ±${s.err.toFixed(1)}` : '');
  const lairLine =
    enc === 'dragon-lair'
      ? ` | woke ${Math.round((woke / (2 * runs)) * 100)}%${woke ? ` at P${(wokeAt / woke).toFixed(1)}, ${ambush} by ambush` : ''} slain ${Math.round((slain / (2 * runs)) * 100)}%${slain ? ` (hard ${Math.round((slainHard / runs) * 100)}%) at P${(slainAt / slain).toFixed(1)}` : ''} chests ${both(opened)} gold kept ${both(kept)}${gor.n ? ` | gorger ${(gor.size / gor.n).toFixed(0)} HP, down ${Math.round((gor.down / gor.n) * 100)}%${gor.down ? ` at P${(gor.downAt / gor.down).toFixed(1)}` : ''}, swallows ${(gor.swallows / gor.n).toFixed(1)}, breaks ${(gor.breaks / gor.n).toFixed(1)}, cut out ${(gor.cuts / gor.n).toFixed(1)}` : ''}`
      : '';
  const line = `${ids.join(',')} | sample ${sample} | built normal ${normal.mean.toFixed(1)}${err(normal)} (${normal.wins}/${runs}) hard ${hard.mean.toFixed(1)}${err(hard)} | stops ${per(stops)} | takedown pts ${per(tk)} | close ${Math.round((close / (2 * runs)) * 100)}% | hard lost ${Math.round(hard.loss * 100)}%, bottom 10% ${hard.p10} | ${lairLine.slice(3) ? `${lairLine.slice(3)} | ` : ''}${enc === 'crypt' ? 'broke' : 'routed'} ${Math.round((broke / (2 * runs)) * 100)}%${enc === 'crypt' ? '' : ` breached ${Math.round((breach / (2 * runs)) * 100)}%`} ${routs ? ` | hard rout at P${(routsAt / routs).toFixed(1)}` : ''} | destroyed (hard) ${Math.round((destroyed / runs) * 100)}%${destroyed ? ` at P${(destroyedAt / destroyed).toFixed(1)}` : ''} | heroes ${Object.entries(
    pts,
  )
    .map(([k, v]) => `${k.slice(0, 2)}:${per(v)}`)
    .join(' ')} | horde ${Object.entries(horde)
    .map(([k, v]) => `${k}:${per(v)}`)
    .join(' ')}`;
  return {
    ids,
    sample,
    normal,
    hard,
    close: close / (2 * runs),
    heroes: Object.fromEntries(Object.entries(pts).map(([k, v]) => [k.slice(0, 2), Math.round((v / runs) * 10) / 10])),
    line,
    games,
  };
}

/**
 * The difference a − b game by game (the same roster and dice), with the paired standard error: the spread of the
 * per-game differences ÷ √games. Far smaller than either side's own ±, since the rosters and dice are shared.
 */
export function pairedDiff(a: GameMargin[], b: GameMargin[]) {
  const key = (g: GameMargin) => `${g[0]}/${g[1]}`;
  const bm = new Map(b.map((g) => [key(g), g]));
  const dn: number[] = [];
  const dh: number[] = [];
  for (const g of a) {
    const o = bm.get(key(g));
    if (!o) continue;
    dn.push(g[2] - o[2]);
    dh.push(g[3] - o[3]);
  }
  const stat = (d: number[]) => {
    const n = d.length;
    const mean = d.reduce((s, x) => s + x, 0) / Math.max(1, n);
    const sd = n > 1 ? Math.sqrt(d.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1)) : 0;
    return { mean, err: n > 1 ? sd / Math.sqrt(n) : 0 };
  };
  return { normal: stat(dn), hard: stat(dh), n: dn.length };
}

// ---- The cache ---------------------------------------------------------------------------------------------------

const CACHE = join(ROOT, 'prototypes/play-calling/.sim-cache');
/** The code a result depends on: the game, the shared rules and data code, the scripts, and the season files. */
const SOURCES = [
  'prototypes/play-calling/src',
  'prototypes/play-calling/scripts',
  'src/rules',
  'src/data',
  'src/engine',
  'src/app',
  'scripts/load-season.ts',
  'public/data',
];
/** The settings a result depends on (the BASE_* ones only shape what is printed after). */
const SETTINGS = [
  'ENC',
  'BOOKS',
  'TOP',
  'EXCLUDE',
  'BENCH',
  'ROSTERS',
  'SEASON',
  'SALTS',
  'ASSIGN',
  'TUNE',
  'BOT',
  'BOTKIND',
  'BUILDER',
  'PLAYER_BOT',
  'PLAYER',
  'SEEDS',
  'BOTPATH',
  'OFFNIGHT',
];

let codeHash: string | undefined;
function hashCode(): string {
  if (codeHash) return codeHash;
  const h = createHash('sha256');
  const walk = (p: string) => {
    const full = join(ROOT, p);
    if (!existsSync(full)) return;
    if (statSync(full).isDirectory()) {
      for (const f of readdirSync(full).sort()) if (!f.startsWith('.')) walk(join(p, f));
    } else if (/\.(ts|tsx|json|mjs)$/.test(p) && !p.endsWith('reference.json')) {
      h.update(relative(ROOT, full));
      h.update(readFileSync(full));
    }
  };
  for (const s of SOURCES) walk(s);
  return (codeHash = h.digest('hex'));
}

/**
 * The results of `run` for the current settings and code: from the cache when they were played before (NOCACHE=1
 * plays them again). A seed shard (SHARD set) never caches: it is part of its parent's run.
 */
export async function runCached(name: string, run: () => Promise<Results>): Promise<Results> {
  if (process.env.SHARD || process.env.NOCACHE) return run();
  const settings = Object.fromEntries(SETTINGS.filter((k) => process.env[k] !== undefined).map((k) => [k, process.env[k]]));
  if (settings.ENC === 'goblin-horde') settings.ENC = 'goblin-raid';
  if (settings.SALTS === undefined) settings.SALTS = '4';
  const key = createHash('sha256')
    .update(JSON.stringify([name, settings, hashCode()]))
    .digest('hex')
    .slice(0, 24);
  const file = join(CACHE, `${name}-${key}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')) as Results;
  const r = await run();
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(file, JSON.stringify(r));
  return r;
}

/**
 * Runs books.ts again with these settings changed (undefined unsets one), quietly, and returns its results. The
 * BASE_* settings are cleared, so the run is the base side of a paired comparison.
 */
export async function spawnSelf(change: Record<string, string | undefined>, script = 'books.ts'): Promise<Results> {
  const out = join(tmpdir(), `books-${process.pid}-${Math.random().toString(36).slice(2)}.json`);
  const env: Record<string, string | undefined> = { ...process.env, ...change, QUIET: '1', JSON_OUT: out };
  for (const k of Object.keys(env)) if (k.startsWith('BASE_') || env[k] === undefined) delete env[k];
  const scriptPath = new URL(`./${script}`, import.meta.url).pathname;
  await new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, [...process.execArgv, scriptPath], { env: env as NodeJS.ProcessEnv, stdio: ['ignore', 'inherit', 'inherit'] });
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${script} exited ${code}`))));
  });
  const r = JSON.parse(readFileSync(out, 'utf8')) as Results;
  rmSync(out, { force: true });
  return r;
}
