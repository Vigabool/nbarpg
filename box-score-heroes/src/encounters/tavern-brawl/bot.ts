// How the bots value a play's effect on the Tavern Brawl: the damages, Brick's grab, the Ballad and the Bouncer.
import type { BotPath } from '../../content';
import type { Game } from '../../engine';
import { balladDue, brawlers, brick, damagesPoints, grog, lute, throwPoints } from './rules';

/**
 * The Tavern Brawl's multi-turn terms for the bots (engine/bot.ts `project`). The horde's turn right after the play is
 * already seen; on top of that: brawlers down save their damages for a few turns, Brick down ends his grabs, Lute down
 * or his Ballad broken saves its bonus, and Grog down ends the throws and the brawlers. The paths: 'race' (the items and
 * the rivals), 'clear' (the brawlers), 'bouncer' (Grog first from halftime).
 */
export function brawlValue(g: Game, after: Game, path?: BotPath): number {
  const b = g.brawl;
  if (!b) return 0;
  const t = g.tuning;
  const left = Math.max(1, 12 - g.possession);
  const standing = (x: Game, id: string) => (x.enemies.find((e) => e.id === id)?.hp ?? 0) > 0;
  const clearW = path === 'clear' ? 1.5 : path === 'race' ? 0.7 : 1;
  let v = 0;
  const down = brawlers(g).filter((e) => !standing(after, e.id)).length;
  v += down * damagesPoints(g, 1, false) * Math.min(3, left) * 0.5 * clearW;
  const k = brick(g);
  if (k && !standing(after, k.id) && t.brawlHordeGrabs) v += t.brawlBrickGrab * 0.4 * Math.min(4, left) * (path === 'race' ? 1.3 : 1);
  const l = lute(g);
  if (l && balladDue(l)) {
    const la = after.enemies.find((e) => e.id === l.id);
    if (la && (la.hp <= 0 || la.fuse !== 1 || la.disabled)) v += t.brawlBalladBonus + brawlers(after).length * t.brawlDamages;
  }
  if (l && !standing(after, l.id)) v += ((t.brawlBalladBonus + 2) * Math.min(4, left)) / Math.max(1, t.brawlBalladEvery) / 2;
  const o = grog(g);
  if (o) {
    const hp = Math.max(0, after.enemies.find((e) => e.id === o.id)?.hp ?? 0);
    if (hp <= 0) v += (throwPoints(g) * 0.5 + t.brawlStep * t.brawlDamages * 0.5) * Math.min(4, left);
    if (path === 'bouncer') v += ((o.hp - hp) * 12) / o.maxHp;
  }
  return v;
}
