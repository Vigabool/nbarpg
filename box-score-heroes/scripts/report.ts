/**
 * The report card: each encounter's suggested book on the 32 built rosters, against the tuning targets.
 *   npx tsx box-score-heroes/scripts/report.ts
 *   … TUNE='{"key":value}' BASE_TUNE='{}'      also the paired difference from the base setting (any BASE_* of books.ts)
 *   … BOTS=smart,player                         more bots (smart: the tuning reference; player: about a skilled player)
 *   … ENCS=crypt,dragon-lair  SALTS=1  OFFNIGHT=star  BOTPATH=…  PLAYER='{…}'
 *   … ONELINE=1 LABEL=x                         one line, for a grid (tools/tune.sh)
 *   … JSON_OUT=file                             the card as JSON
 * Every run goes through books.ts, so its results are cached: a setting already played (the baseline above all)
 * costs nothing the second time.
 *
 * Targets (the handoff's "Tuning method"): the smart bot near +16 on Normal and +6 on Hard, 20–45% close games. A
 * margin is "on target" within 3 points or twice its ±; "easy" above, "hard" below. The other bots are read, not judged.
 */
import { writeFileSync } from 'node:fs';
import { ENCOUNTERS, suggestedPlaybook } from '../src/content';
import { pairedDiff, spawnSelf, type Results } from './results';

export const TARGETS = { normal: 16, hard: 6, close: [0.2, 0.45] as const, slack: 3 };

const encs = (process.env.ENCS ?? ENCOUNTERS.join(',')).split(',');
const bots = (process.env.BOTS ?? 'smart').split(',');
const BASE_KEYS = ['TUNE', 'BOT', 'BOTKIND', 'BOTPATH', 'PLAYER', 'OFFNIGHT', 'BOOKS'];
const paired = BASE_KEYS.some((k) => process.env[`BASE_${k}`] !== undefined);
const NAMES: Record<string, string> = {
  'goblin-raid': 'Goblin Raid',
  crypt: 'Crypt',
  'dragon-lair': "Dragon's Lair",
  'caravan-run': 'Caravan Run',
  'tavern-brawl': 'Tavern Brawl',
  'standing-stones': 'Standing Stones',
  'hydras-fen': "Hydra's Fen",
};

interface Row {
  encounter: string;
  bot: string;
  book: string[];
  normal: number;
  normalErr: number;
  hard: number;
  hardErr: number;
  hardLost: number;
  hardP10: number;
  close: number;
  verdict: { normal: string; hard: string; close: string } | null;
  delta?: { normal: number; normalErr: number; hard: number; hardErr: number; label: string };
}

const verdict = (x: number, err: number, target: number) =>
  Math.abs(x - target) <= Math.max(TARGETS.slack, 2 * err) ? 'on target' : x > target ? 'easy' : 'hard';

const rows: Row[] = [];
let rosters = 0;
for (const enc of encs)
  for (const bot of bots) {
    const book = suggestedPlaybook(enc);
    const env: Record<string, string | undefined> = { ENC: enc, BOOKS: book.join(','), BOTKIND: bot, BUILDER: undefined, PLAYER_BOT: undefined };
    const r: Results = await spawnSelf(env);
    const b = r.books[0];
    rosters = r.rosters;
    const row: Row = {
      encounter: enc,
      bot,
      book,
      normal: b.normal.mean,
      normalErr: b.normal.err,
      hard: b.hard.mean,
      hardErr: b.hard.err,
      hardLost: b.hard.loss,
      hardP10: b.hard.p10,
      close: b.close,
      verdict:
        bot === 'smart'
          ? {
              normal: verdict(b.normal.mean, b.normal.err, TARGETS.normal),
              hard: verdict(b.hard.mean, b.hard.err, TARGETS.hard),
              close: b.close < TARGETS.close[0] ? 'few close' : b.close > TARGETS.close[1] ? 'many close' : 'ok',
            }
          : null,
    };
    if (paired) {
      const baseEnv: Record<string, string | undefined> = { ...env };
      for (const k of BASE_KEYS) if (process.env[`BASE_${k}`] !== undefined) baseEnv[k] = process.env[`BASE_${k}`] || undefined;
      const base = await spawnSelf(baseEnv);
      const d = pairedDiff(b.games, base.books[0].games);
      row.delta = {
        normal: d.normal.mean,
        normalErr: d.normal.err,
        hard: d.hard.mean,
        hardErr: d.hard.err,
        label: BASE_KEYS.filter((k) => process.env[`BASE_${k}`] !== undefined).join(', '),
      };
    }
    rows.push(row);
  }

const f = (x: number) => `${x >= 0 ? '+' : ''}${x.toFixed(1)}`;
const pm = (e: number) => (e ? ` ±${e.toFixed(1)}` : '');
if (process.env.ONELINE) {
  const parts = rows.map(
    (r) =>
      `${NAMES[r.encounter] ?? r.encounter}${bots.length > 1 ? ` (${r.bot})` : ''} ${f(r.normal)} / ${f(r.hard)} (close ${Math.round(r.close * 100)}%)${r.delta ? ` Δ ${f(r.delta.normal)}${pm(r.delta.normalErr)} / ${f(r.delta.hard)}${pm(r.delta.hardErr)}` : ''}`,
  );
  console.log(`${process.env.LABEL ?? 'report'} | ${parts.join(' | ')}`);
} else {
  const s = Number(process.env.SALTS ?? 4);
  console.log(
    `Suggested books, ${rosters} built rosters × ${s} seed${s > 1 ? 's' : ''}${process.env.TUNE ? `, TUNE ${process.env.TUNE}` : ''}${process.env.OFFNIGHT ? `, cold ${process.env.OFFNIGHT}` : ''}. Targets (smart bot): Normal +${TARGETS.normal}, Hard +${TARGETS.hard}, close ${TARGETS.close[0] * 100}–${TARGETS.close[1] * 100}%.\n`,
  );
  const head = ['Encounter', 'Bot', 'Normal', 'Hard', 'Hard lost', 'Hard bottom 10%', 'Close', 'Verdict'];
  if (paired) head.push(`Δ vs base (${rows[0]?.delta?.label}), Normal / Hard`);
  console.log(`| ${head.join(' | ')} |`);
  console.log(`|${head.map(() => '---').join('|')}|`);
  for (const r of rows)
    console.log(
      `| ${[
        NAMES[r.encounter] ?? r.encounter,
        r.bot,
        `${f(r.normal)}${pm(r.normalErr)}`,
        `${f(r.hard)}${pm(r.hardErr)}`,
        `${Math.round(r.hardLost * 100)}%`,
        f(r.hardP10),
        `${Math.round(r.close * 100)}%`,
        r.verdict ? `${r.verdict.normal} / ${r.verdict.hard}${r.verdict.close === 'ok' ? '' : `, ${r.verdict.close}`}` : '—',
        ...(r.delta ? [`${f(r.delta.normal)}${pm(r.delta.normalErr)} / ${f(r.delta.hard)}${pm(r.delta.hardErr)}`] : []),
      ].join(' | ')} |`,
    );
}
if (process.env.JSON_OUT) writeFileSync(process.env.JSON_OUT, JSON.stringify({ targets: TARGETS, rows }, null, 1));
