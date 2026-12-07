/**
 * Calibrates the player bot (bots.ts PLAYER: the builder played like a person) on the user's playtests.
 *   npx tsx prototypes/play-calling/scripts/calibrate-player.ts
 *   … GAMES=16          dice seeds per encounter and style (the sample week, Hard, as the user plays it)
 *   … MODE=edge          fit the player bot's lead over the smart bot to EDGE (default 15: the user beats the smart bot
 *                        by 10–30 on Hard, the handoff). Robust to rule changes since the playtests.
 *   … MODE=absolute      fit the user's own margins in playtests.json (weighted). Use once there are playtests on the
 *                        current rules.
 *   … GRID='[{"beam":6,"temperature":2}, …]'   other styles to try
 * Prints each style's Hard margin per encounter beside the smart bot, the builder and the user, and the best fit.
 * The styles run in parallel, one process per core.
 */
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { spawn } from 'node:child_process';
import { ENCOUNTERS, suggestedPlaybook, planPlay } from '../src/content';
import type { BuildStyle } from '../src/engine';
import { loadSeasonFile } from '../../../scripts/load-season';
import { sampleWeek } from '../src/setup/buildWeek';
import { setWeek } from '../src/week';
import { playGame, type BotKind } from './bots';
import { saltOf } from './seeds';

type Style = Omit<BuildStyle, 'random'>;
interface Task {
  enc: string;
  kind: BotKind;
  style?: Style;
}

const GAMES = Number(process.env.GAMES ?? 16);

/** One task: GAMES Hard games of the sample week; their margins. */
function runTask(t: Task): number[] {
  setWeek(sampleWeek(loadSeasonFile('2025-26'), t.enc));
  const book = suggestedPlaybook(t.enc).map((id) => planPlay(id)!);
  return Array.from({ length: GAMES }, (_, i) => {
    const g = playGame({ kind: t.kind, book, style: t.style }, 'hard', saltOf(i)).game;
    return g.score.party - g.score.horde;
  });
}

if (process.env.TASK) {
  process.stdout.write(`@@task ${JSON.stringify(runTask(JSON.parse(process.env.TASK)))}\n`);
  process.exit(0);
}

const encs = (process.env.ENCS ?? ENCOUNTERS.join(',')).split(',');
const grid: Style[] = process.env.GRID
  ? JSON.parse(process.env.GRID)
  : [3, 6, 12].flatMap((beam) => [0.5, 1, 2, 4, 8].map((temperature) => ({ beam, temperature, choices: 6 })));
const tasks: Task[] = encs.flatMap((enc) => [
  { enc, kind: 'smart' as BotKind },
  { enc, kind: 'builder' as BotKind },
  ...grid.map((style) => ({ enc, kind: 'player' as BotKind, style })),
]);

/** Runs the tasks on a pool of child processes. */
async function pool(ts: Task[]): Promise<number[][]> {
  const out: number[][] = new Array(ts.length);
  let next = 0;
  const jobs = Math.max(1, Number(process.env.JOBS ?? availableParallelism()));
  const worker = async () => {
    while (next < ts.length) {
      const i = next++;
      out[i] = await new Promise<number[]>((resolve, reject) => {
        const child = spawn(process.execPath, [...process.execArgv, ...process.argv.slice(1)], {
          env: { ...process.env, TASK: JSON.stringify(ts[i]) },
          stdio: ['ignore', 'pipe', 'inherit'],
        });
        let text = '';
        child.stdout.on('data', (d) => (text += d));
        child.on('error', reject);
        child.on('close', (code) => {
          const line = text.split('\n').find((l) => l.startsWith('@@task '));
          if (code !== 0 || !line) reject(new Error(`task ${JSON.stringify(ts[i])} failed (exit ${code})`));
          else resolve(JSON.parse(line.slice(7)));
        });
      });
    }
  };
  await Promise.all(Array.from({ length: jobs }, worker));
  return out;
}

const started = Date.now();
const res = await pool(tasks);
const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);
const se = (xs: number[]) => {
  const m = mean(xs);
  return xs.length > 1 ? Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1) / xs.length) : 0;
};
const at = (enc: string, kind: BotKind, style?: Style) =>
  res[tasks.findIndex((t) => t.enc === enc && t.kind === kind && JSON.stringify(t.style) === JSON.stringify(style))];

const plays = (
  JSON.parse(readFileSync(new URL('./playtests.json', import.meta.url), 'utf8')) as {
    games: { encounter: string; score: [number, number]; weight?: number }[];
  }
).games;
const user = Object.fromEntries(
  encs.map((enc) => {
    const g = plays.filter((p) => p.encounter === enc);
    const w = g.reduce((s, p) => s + (p.weight ?? 1), 0);
    return [enc, w ? g.reduce((s, p) => s + (p.weight ?? 1) * (p.score[0] - p.score[1]), 0) / w : NaN];
  }),
);
const MODE = process.env.MODE ?? 'edge';
const EDGE = Number(process.env.EDGE ?? 15);
const f = (x: number) => `${x >= 0 ? '+' : ''}${x.toFixed(1)}`;

console.log(`Sample week, Hard, ${GAMES} dice seeds each, the suggested book (${((Date.now() - started) / 1000).toFixed(0)} s).`);
console.log(`| Bot | ${encs.join(' | ')} | Fit (${MODE === 'edge' ? `lead over smart vs ${f(EDGE)}` : 'vs the user'}: RMS) |`);
console.log(`|---|${encs.map(() => '---').join('|')}|---|`);
console.log(`| user (playtests.json, weighted) | ${encs.map((e) => f(user[e])).join(' | ')} | |`);
for (const kind of ['smart', 'builder'] as BotKind[])
  console.log(`| ${kind} | ${encs.map((e) => `${f(mean(at(e, kind)))} ±${se(at(e, kind)).toFixed(1)}`).join(' | ')} | |`);
const fits = grid.map((style) => {
  const errs = encs.map((e) => {
    const m = mean(at(e, 'player', style));
    return MODE === 'edge' ? m - mean(at(e, 'smart')) - EDGE : m - user[e];
  });
  return { style, rms: Math.sqrt(mean(errs.map((x) => x * x))) };
});
for (const { style, rms } of fits)
  console.log(
    `| player ${JSON.stringify(style)} | ${encs.map((e) => `${f(mean(at(e, 'player', style)))} ±${se(at(e, 'player', style)).toFixed(1)}`).join(' | ')} | ${rms.toFixed(1)} |`,
  );
const best = fits.reduce((a, b) => (b.rms < a.rms ? b : a));
console.log(`\nBest fit: PLAYER='${JSON.stringify(best.style)}' (RMS ${best.rms.toFixed(1)}).`);
