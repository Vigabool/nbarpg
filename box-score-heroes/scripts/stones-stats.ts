/**
 * The Standing Stones over the 32 built rosters: the margin, where each side's points come from (the Circle's claims and
 * holds, hits, takedowns), who holds the Circle and how often it changes hands. For tuning the stones
 * (docs/concept-standing-stones.md). Lock-in: one side holds 9+ of 12; stalemate: no claim before P6.
 * Run: [TUNE='{"stonesSwayMax":10}'] [HARD=1] [BOTKIND=player] [BOTPATH=hold|clear|eclipse] npx tsx … box-score-heroes/scripts/stones-stats.ts
 */
import { planPlay, suggestedPlaybook, type BotPath } from '../src/content';
import { loadSeasonFile } from '../../scripts/load-season';
import { builtRosters } from '../src/setup/auto';
import { botKindFromEnv, playGame } from './bots';

const book = suggestedPlaybook('standing-stones').map((id) => planPlay(id)!);
const weeks = builtRosters(loadSeasonFile('2025-26'), 'standing-stones', { weeks: 8, assign: 'app' });
const diff = process.env.HARD ? 'hard' : 'normal';
const path = process.env.BOTPATH as BotPath | undefined;
const sum: Record<string, number> = {};
const add = (k: string, v: number) => (sum[k] = (sum[k] ?? 0) + v);
let close = 0;
for (const s of weeks) {
  const g = playGame({ kind: botKindFromEnv(), book, path }, s.week, diff).game;
  const st = g.stones!;
  const m = g.score.party - g.score.horde;
  if (Math.abs(m) <= 8) close += 1;
  add('margin', m);
  add('party', g.score.party);
  add('horde', g.score.horde);
  add('pCircle', st.pts.party);
  add('hCircle', st.pts.horde);
  add('pTake', g.stats.party.takedowns);
  add('pShots', g.stats.party.shots);
  add('hHits', g.stats.horde.hits);
  add('hKOs', g.stats.horde.takedowns);
  add('pClaims', st.claims.party);
  add('hClaims', st.claims.horde);
  add('pHeld', st.held.party);
  add('hHeld', st.held.horde);
  add('changes', st.log.length);
  add('snipes', st.snipes);
  add('lockin', Math.max(st.held.party, st.held.horde) >= 9 ? 1 : 0);
  add('stalemate', !st.log.length || st.log[0].at >= 6 ? 1 : 0);
  add('first', st.log.length ? st.log[0].at + 1 : 13);
  add('firstHorde', st.log[0]?.side === 'horde' ? 1 : 0);
  add('moon', st.moonshots);
  add('moonSpoiled', st.moonSpoiled);
  add('fill.chant', st.chantFill);
  add('fill.rite', st.riteFill);
  add('fill.king', st.kingFill);
  add('kingDown', st.kingDownAt !== undefined ? 1 : 0);
  add('kingAt', st.kingDownAt !== undefined ? st.kingDownAt + 1 : 0);
  add('druidAt', st.druidDownAt !== undefined ? st.druidDownAt + 1 : 13);
  add('guardAt', st.guardianDownAt !== undefined ? st.guardianDownAt + 1 : 13);
  add('cleared', g.mercy ? 1 : 0);
  add('clearBonus', g.clearBonus ?? 0);
}
const n = weeks.length;
const f = (k: string) => ((sum[k] ?? 0) / n).toFixed(1);
console.log(`${n} games (${diff}${path ? `, ${path}` : ''}): margin ${f('margin')} (${f('party')}–${f('horde')}), close ${Math.round((close / n) * 100)}%`);
console.log(`  you: Circle ${f('pCircle')}, takedowns ${f('pTake')}, buckets ${f('pShots')}, clear bonus ${f('clearBonus')} (cleared ${sum.cleared ?? 0})`);
console.log(`  horde: Circle ${f('hCircle')}, hits ${f('hHits')}, hero KOs ${f('hKOs')}`);
console.log(
  `  claims you ${f('pClaims')} / horde ${f('hClaims')} · held you ${f('pHeld')} / horde ${f('hHeld')} · hands changed ${f('changes')} · first claim P${f('first')} (horde first ${sum.firstHorde ?? 0}/${n}) · snipes ${f('snipes')} · lock-in ${sum.lockin ?? 0} · stalemate ${sum.stalemate ?? 0}`,
);
console.log(
  `  horde Sway: chant ${f('fill.chant')}, Rite ${f('fill.rite')}, King ${f('fill.king')} · Moonshots ${f('moon')} (spoiled ${f('moonSpoiled')}) · Druid down P${f('druidAt')} · Guardian down P${f('guardAt')} · King down ${sum.kingDown ?? 0}${sum.kingDown ? ` (P${((sum.kingAt ?? 0) / sum.kingDown).toFixed(1)})` : ''}`,
);
