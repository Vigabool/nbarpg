/**
 * What the bots call at the Standing Stones: each play's count, how often it aims at a stone, and the stones claimed.
 * Run: [BOTKIND=smart|builder|player] [HARD=1] [TUNE=…] npx tsx … box-score-heroes/scripts/stones-plays.ts
 */
import { planPlay, suggestedPlaybook } from '../src/content';
import { DEFAULT_TUNING, newGame, onField } from '../src/engine';
import { loadSeasonFile } from '../../scripts/load-season';
import { builtRosters } from '../src/setup/auto';
import { builderCall, botKindFromEnv, smartCall } from './bots';
import { playOut } from './play';

const kind = botKindFromEnv();
const book = suggestedPlaybook('standing-stones').map((id) => planPlay(id)!);
const weeks = builtRosters(loadSeasonFile('2025-26'), 'standing-stones', { weeks: 8, assign: 'app' });
const tally: Record<string, { n: number; stone: number }> = {};
let margin = 0;
let claims = 0;
for (const s of weeks) {
  const g0 = newGame(s.week, { ...DEFAULT_TUNING, ...JSON.parse(process.env.TUNE ?? '{}') }, process.env.HARD ? 'hard' : 'normal');
  const g = playOut(g0, book, (g) => (kind === 'smart' ? smartCall(g, book) : builderCall(g, book)), {
    possession: (r, before) => {
      if (!r.play) return;
      const t = onField(before).find((e) => e.id === r.targetId);
      const key = r.play.steps.length > 1 && !book.some((p) => p.id === r.play!.id) ? `built:${r.play.steps.map((x) => x.move).join('>')}` : r.play.id;
      const row = (tally[key] ??= { n: 0, stone: 0 });
      row.n += 1;
      if (t?.kind === 'circle') row.stone += 1;
    },
  });
  margin += g.score.party - g.score.horde;
  claims += g.stones!.claims.party;
}
const n = weeks.length;
console.log(`${kind}: margin ${(margin / n).toFixed(1)}, your claims ${(claims / n).toFixed(1)}`);
for (const [k, v] of Object.entries(tally)
  .sort((a, b) => b[1].n - a[1].n)
  .slice(0, 12))
  console.log(`  ${k.padEnd(40)} ${(v.n / n).toFixed(2)} a game, ${(v.stone / n).toFixed(2)} aimed at a stone`);
