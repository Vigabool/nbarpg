/**
 * One sample-week game, possession by possession: the call the smart bot made (bots.ts smartCall: an Iso when the book
 * runs dry) and what was on the floor after.
 * Run: ENC=dragon-lair STRATEGY=dl-heist [HARD=1] npx tsx box-score-heroes/scripts/trace.ts
 */
import { PLANS, planPlay, suggestedPlaybook, type BotPath, type Play } from '../src/content';
import { DEFAULT_TUNING, newGame, onField } from '../src/engine';
import { smartCall } from './bots';
import { playOut } from './play';
import { FIXED_WEEK } from '../src/week';
import { sampleWeek } from '../src/setup/buildWeek';
import { loadSeasonFile } from '../../scripts/load-season';

const week = process.env.ENC ? sampleWeek(loadSeasonFile('2025-26'), process.env.ENC) : FIXED_WEEK;
const plan = process.env.STRATEGY ? PLANS.find((p) => p.id === process.env.STRATEGY) : undefined;
const book: Play[] = (plan?.playbook ?? suggestedPlaybook(process.env.ENC)).map((id) => planPlay(id)!);
const path = (process.env.BOTPATH as BotPath | undefined) ?? plan?.path;
const g0 = newGame(week, { ...DEFAULT_TUNING, ...JSON.parse(process.env.TUNE ?? '{}') }, process.env.HARD ? 'hard' : 'normal');
playOut(g0, book, (g) => smartCall(g, book, path), {
  possession: (r, before) => {
    const g = r.game;
    if (r.play) {
      const t = onField(before).find((e) => e.id === r.targetId);
      if (process.env.FRAMES) for (const f of r.frames) if (new RegExp(process.env.FRAMES).test(f.text)) console.log(`     · ${f.text}`);
      console.log(`P${before.possession + 1} ${r.play.id} → ${t?.name ?? r.targetId} | ${g.score.party}–${g.score.horde}`);
    }
    const w = g.wagon;
    if (w)
      console.log(
        `   mile ${w.miles}/${w.city}${w.inCity ? ' CITY' : ''} stall ${w.stallPts} ford ${w.fordPts} torch ${w.torchPts} | ${onField(g)
          .map((e) => `${e.name}${e.fuse !== undefined ? `{${e.fuse}}` : ''} ${e.hp}`)
          .join(', ')}`,
      );
    const br = g.brawl;
    if (br)
      console.log(
        `   floor [${br.floor.join(',')}] eyed ${br.eyed ?? '-'} dmg ${br.damagesPts} thrown ${br.thrown}/${br.throws} brick ${br.brickGot} | ${onField(g)
          .map((e) => `${e.name}${e.fuse !== undefined ? `{${e.fuse}}` : ''} ${e.hp}`)
          .join(', ')}`,
      );
    const st = g.stones;
    if (st)
      console.log(
        `   owner [${st.owner.map((o) => (o ? o[0] : '-')).join('')}] sway [${st.sway.join(',')}] ward ${st.ward} | ${onField(g)
          .map((e) => `${e.name}${e.stone !== undefined ? `#${e.stone}` : ''} ${e.hp}`)
          .join(', ')}`,
      );
    const hy = g.hydra;
    if (hy)
      console.log(
        `   seared ${hy.seared} cuts ${hy.cuts}/${hy.searedCuts} venom ${hy.venomPts} sweep ${hy.sweepPts} | ${onField(g)
          .map((e) => `${e.name}${e.fuse !== undefined ? `{${e.fuse}}` : ''}${e.armor ? `[A${e.armor}]` : ''} ${e.hp}`)
          .join(', ')}`,
      );
    const l = g.lair;
    if (l)
      console.log(
        `   noise ${l.meter}/${l.max}${l.awake ? ' AWAKE' : ''} gold ${l.loot} opened ${l.opened} | ${onField(g)
          .map((e) => `${e.name}${e.guardOf ? `[g:${e.guardOf}]` : ''}${e.kind === 'chest' ? `(${e.id})` : ''} ${e.hp}`)
          .join(', ')}`,
      );
  },
});
