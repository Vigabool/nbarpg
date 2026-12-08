/**
 * The Caravan Run's wagon over the 32 built rosters: how far it gets, how often it reaches the city, and where the
 * horde's points come from (stall, Ford, Torch). For tuning the road (docs/concept-caravan-run.md).
 * Run: [TUNE='{"wagonCity":7}'] [HARD=1] [BOTKIND=player] npx tsx … prototypes/play-calling/scripts/caravan-wagon.ts
 */
import { planPlay, suggestedPlaybook } from '../src/content';
import { loadSeasonFile } from '../../../scripts/load-season';
import { builtRosters } from '../src/setup/auto';
import { botKindFromEnv, playGame } from './bots';

const book = suggestedPlaybook('caravan-run').map((id) => planPlay(id)!);
const weeks = builtRosters(loadSeasonFile('2025-26'), 'caravan-run', { weeks: 8, assign: 'app' });
const diff = process.env.HARD ? 'hard' : 'normal';
let miles = 0,
  city = 0,
  cityAt = 0,
  stall = 0,
  ford = 0,
  torch = 0,
  margin = 0,
  ogreDown = 0;
for (const s of weeks) {
  const g = playGame({ kind: botKindFromEnv(), book }, s.week, diff).game;
  const w = g.wagon!;
  miles += w.miles;
  if (w.inCity) (city++, (cityAt += (w.cityAt ?? 0) + 1));
  if (w.ogreDownAt !== undefined) ogreDown++;
  stall += w.stallPts;
  ford += w.fordPts;
  torch += w.torchPts;
  margin += g.score.party - g.score.horde;
}
const n = weeks.length;
const f = (x: number) => (x / n).toFixed(1);
console.log(
  `${n} games (${diff}): margin ${f(margin)} · miles ${f(miles)} · in the city ${city}${city ? ` (at P${(cityAt / city).toFixed(1)})` : ''} · Ogre down ${ogreDown} · horde: stall ${f(stall)}, Ford ${f(ford)}, Torch ${f(torch)}`,
);
