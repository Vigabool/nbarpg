/**
 * One sample-week game, possession by possession: the call the smart bot made and what was on the floor after.
 * Run: ENC=dragon-lair STRATEGY=dl-heist [HARD=1] npx tsx prototypes/play-calling/scripts/trace.ts
 */
import { PLANS, planPlay, suggestedPlaybook, type BotPath, type Play } from '../src/content';
import {
  DEFAULT_TUNING,
  autoDefense,
  bestCall,
  halftimeAdjustment,
  newGame,
  onField,
  playAvailable,
  runPossession,
  startSecondHalf,
  holdPossession,
} from '../src/engine';
import { setWeek } from '../src/week';
import { sampleWeek } from '../src/setup/buildWeek';
import { loadSeasonFile } from '../../../scripts/load-season';

if (process.env.ENC) setWeek(sampleWeek(loadSeasonFile('2025-26'), process.env.ENC));
const plan = process.env.STRATEGY ? PLANS.find((p) => p.id === process.env.STRATEGY) : undefined;
const book: Play[] = (plan?.playbook ?? suggestedPlaybook(process.env.ENC)).map((id) => planPlay(id)!);
const path = (process.env.BOTPATH as BotPath | undefined) ?? plan?.path;
let g = newGame({ ...DEFAULT_TUNING, ...JSON.parse(process.env.TUNE ?? '{}') }, process.env.HARD ? 'hard' : 'normal');
while (g.phase !== 'final') {
  if (g.phase === 'halftime') {
    g = startSecondHalf(g, halftimeAdjustment(g, book));
    continue;
  }
  const pool = book.filter((p) => playAvailable(g, p).ok);
  const best = pool.length ? bestCall(g, pool, path) : null;
  const before = g.possession;
  if (!best) g = holdPossession(g, autoDefense(g, new Set())).game;
  else {
    const play = pool.find((p) => p.id === best.playId)!;
    const t = onField(g).find((e) => e.id === best.targetId);
    const r = runPossession(g, play, best.targetId, autoDefense(g, new Set(play.steps.map((s) => s.cls))));
    g = r.game;
    if (process.env.FRAMES) for (const f of r.frames) if (new RegExp(process.env.FRAMES).test(f.text)) console.log(`     · ${f.text}`);
    console.log(`P${before + 1} ${play.id} → ${t?.name ?? best.targetId} | ${g.score.party}–${g.score.horde}`);
  }
  const l = g.lair;
  if (l)
    console.log(
      `   noise ${l.meter}/${l.max}${l.awake ? ' AWAKE' : ''} gold ${l.loot} opened ${l.opened} | ${onField(g)
        .map((e) => `${e.name}${e.guardOf ? `[g:${e.guardOf}]` : ''}${e.kind === 'chest' ? `(${e.id})` : ''} ${e.hp}`)
        .join(', ')}`,
    );
}
