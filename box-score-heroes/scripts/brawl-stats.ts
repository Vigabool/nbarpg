/**
 * The Tavern Brawl over the 32 built rosters: the margin, where the horde's points come from (the damages, hits, Throw
 * Out) and how the floor is used. For tuning the brawl (docs/concept-tavern-brawl.md).
 * Run: [TUNE='{"brawlDamages":2}'] [HARD=1] [BOTKIND=player] npx tsx … box-score-heroes/scripts/brawl-stats.ts
 */
import { planPlay, suggestedPlaybook } from '../src/content';
import { loadSeasonFile } from '../../scripts/load-season';
import { builtRosters } from '../src/setup/auto';
import { botKindFromEnv, playGame } from './bots';

const book = suggestedPlaybook('tavern-brawl').map((id) => planPlay(id)!);
const weeks = builtRosters(loadSeasonFile('2025-26'), 'tavern-brawl', { weeks: 8, assign: 'app' });
const diff = process.env.HARD ? 'hard' : 'normal';
const sum: Record<string, number> = {};
const add = (k: string, v: number) => (sum[k] = (sum[k] ?? 0) + v);
for (const s of weeks) {
  const g = playGame({ kind: botKindFromEnv(), book }, s.week, diff).game;
  const b = g.brawl!;
  add('margin', g.score.party - g.score.horde);
  add('party', g.score.party);
  add('horde', g.score.horde);
  add('damages', b.damagesPts);
  add('hits', g.stats.horde.hits - b.throwPts);
  add('heroKOs', g.stats.horde.takedowns);
  add('turnovers', g.stats.horde.turnovers);
  add('throwPts', b.throwPts);
  add('throws', b.throws);
  add('thrown', b.thrown);
  add('grabbed', b.brickGot);
  add('grogDown', b.grogDownAt !== undefined ? 1 : 0);
  add('grogAt', b.grogDownAt !== undefined ? b.grogDownAt + 1 : 0);
  add('cleared', g.mercy ? 1 : 0);
  for (const [i, n] of Object.entries(b.used)) add(`used.${i}`, n ?? 0);
}
const n = weeks.length;
const f = (k: string) => ((sum[k] ?? 0) / n).toFixed(1);
console.log(
  `${n} games (${diff}): margin ${f('margin')} (${f('party')}–${f('horde')}) · horde: damages ${f('damages')}, hits ${f('hits')}, hero KOs ${f('heroKOs')}, turnovers ${f('turnovers')}, throws ${f('throwPts')} (${f('thrown')} of ${f('throws')}) · rivals grabbed ${f('grabbed')} · Grog down ${sum.grogDown ?? 0}${sum.grogDown ? ` (P${((sum.grogAt ?? 0) / sum.grogDown).toFixed(1)})` : ''} · cleared ${sum.cleared ?? 0}`,
);
console.log(
  `items used: ${Object.keys(sum)
    .filter((k) => k.startsWith('used.'))
    .map((k) => `${k.slice(5)} ${f(k)}`)
    .join(', ')}`,
);
