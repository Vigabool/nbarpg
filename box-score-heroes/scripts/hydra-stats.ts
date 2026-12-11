/**
 * The Hydra's Fen over the 32 built rosters: the margin, where each side's points come from (venom, Tail Sweep, hits,
 * takedowns), the heads cut and seared, the stumps and the Heart. For tuning the Fen (docs/concept-hydras-fen.md).
 * Run: [TUNE='{"hydraVenom":2}'] [HARD=1] [BOTKIND=player] [BOTPATH=sear|heart|grow] [OFFNIGHT=wizard] npx tsx box-score-heroes/scripts/hydra-stats.ts
 */
import { planPlay, suggestedPlaybook, type BotPath, type Cls } from '../src/content';
import { loadSeasonFile } from '../../scripts/load-season';
import { builtRosters } from '../src/setup/auto';
import { botKindFromEnv, playGame } from './bots';

const book = (process.env.BOOKS?.split(',') ?? suggestedPlaybook('hydras-fen')).map((id) => planPlay(id)!);
const weeks = builtRosters(loadSeasonFile('2025-26'), 'hydras-fen', { weeks: 8, assign: 'app' });
const diff = process.env.HARD ? 'hard' : 'normal';
const path = process.env.BOTPATH as BotPath | undefined;
const off = process.env.OFFNIGHT as Cls | undefined;
const sum: Record<string, number> = {};
const add = (k: string, v: number) => (sum[k] = (sum[k] ?? 0) + v);
let close = 0;
let won = 0;
for (const s of weeks) {
  const week = off ? { ...s.week, heroes: s.week.heroes.map((h) => (h.cls === off ? { ...h, tier: 'cold' as const } : h)) } : s.week;
  const played = playGame({ kind: botKindFromEnv(), book, path }, week, diff);
  const g = played.game;
  add('h1p', played.half.party);
  add('h1h', played.half.horde);
  add('h2p', g.score.party - played.half.party);
  add('h2h', g.score.horde - played.half.horde);
  const st = g.hydra!;
  const m = g.score.party - g.score.horde;
  if (Math.abs(m) <= 8) close += 1;
  if (m > 0) won += 1;
  add('margin', m);
  add('party', g.score.party);
  add('horde', g.score.horde);
  add('pTake', g.stats.party.takedowns);
  add('pShots', g.stats.party.shots);
  add('pObj', g.stats.party.objectives);
  add('hHits', g.stats.horde.hits);
  add('hKOs', g.stats.horde.takedowns);
  add('hTurn', g.stats.horde.turnovers);
  add('venom', st.venomPts);
  add('sweep', st.sweepPts);
  add('cuts', st.cuts);
  add('searedCuts', st.searedCuts);
  add('stumpsSeared', st.stumpsSeared);
  add('regrew', st.regrew);
  add('grown', st.grown);
  add('torn', st.torn);
  add('headsMax', st.headsMax);
  add('slain', st.slain ? 1 : 0);
  add('slainAt', st.heartDownAt !== undefined ? st.heartDownAt + 1 : 0);
  add('cleared', g.mercy ? 1 : 0);
}
const n = weeks.length;
const f = (k: string) => ((sum[k] ?? 0) / n).toFixed(1);
console.log(
  `${n} games (${diff}${path ? `, ${path}` : ''}${off ? `, cold ${off}` : ''}): margin ${f('margin')} (${f('party')}–${f('horde')}), won ${won}/${n}, close ${Math.round((close / n) * 100)}%`,
);
console.log(`  halves: first ${f('h1p')}–${f('h1h')}, second ${f('h2p')}–${f('h2h')}`);
console.log(
  `  you: takedowns ${f('pTake')}, buckets ${f('pShots')}, objectives ${f('pObj')} · horde: venom ${f('venom')}, sweep ${f('sweep')}, hits ${f('hHits')}, hero KOs ${f('hKOs')}, turnovers ${f('hTurn')}`,
);
console.log(
  `  heads cut ${f('cuts')} (seared at once ${f('searedCuts')}) · stumps seared ${f('stumpsSeared')}, regrew ${f('regrew')} (+${f('grown')} heads), torn ${f('torn')} · most heads ${f('headsMax')} · Heart pierced ${sum.slain ?? 0}/${n}${sum.slain ? ` (P${((sum.slainAt ?? 0) / sum.slain).toFixed(1)})` : ''}`,
);
