// How the bots value a play's effect on the Dragon's Lair: noise, gold, chests, the Gorger, traps and the dragon.
import { CLASSES, type BotPath } from '../../content';
import { BOT, onField, type Game } from '../../engine';
import { chestLocked, dragon, guardsOf, snorePoints } from './rules';

/**
 * The Dragon's Lair's multi-turn terms for the bots (the objective term of a play's projection, engine/bot.ts `project`): noise costs the snore's rise for the turns left (and waking costs
 * Fire Breath, unless the plan is to slay); gold counts on the heist; the Priest's chant broken saves its noise; a
 * Wyrmling down saves the gold it carries; a vent blocked saves its eruptions; and on the slayer's path every point of
 * damage on the dragon is progress. The paths: 'heist' (quiet, gold), 'grab' (takedowns, noise matters less), 'slayer'.
 */
export function lairValue(g: Game, after: Game, path?: BotPath): number {
  const lair = g.lair!;
  const la = after.lair!;
  const left = Math.max(1, 12 - g.possession);
  const hitPts = g.difficulty === 'hard' && g.tuning.hardHitPoints ? g.tuning.hardHitPoints : g.tuning.hordeHitPoints;
  const standing = (x: Game, id: string) => (x.enemies.find((e) => e.id === id)?.hp ?? 0) > 0;
  let v = 0;
  const d = dragon(g);
  const slayer = path === 'slayer';
  if (d && !lair.awake && !slayer) {
    // Each point of noise raises the snore by 1/snoreStep for the rest of the game; filling the meter wakes the dragon.
    const noise = la.meter - lair.meter;
    v -= (noise * left * (path === 'grab' ? 0.5 : 1)) / g.tuning.snoreStep;
    if ((la.meter >= la.max || la.ambushed) && !(lair.meter >= lair.max))
      v -= (g.tuning.breathPoints + 1.5 + (g.tuning.dragonCalls ? hitPts * 0.6 : 0) - snorePoints(g)) * left * (path === 'grab' ? 0.4 : 0.8);
    // The Priest's chant about to finish: breaking it saves its noise.
    const pr = onField(g).find((e) => e.kind === 'shaman' && e.fuse === 1);
    const prAfter = pr && after.enemies.find((e) => e.id === pr.id);
    if (pr && prAfter && (prAfter.hp <= 0 || prAfter.fuse !== 1)) v += (g.tuning.chantNoise * left * (path === 'grab' ? 0.5 : 1)) / g.tuning.snoreStep;
  }
  // Gold: worth most on the heist (it's the point), a little otherwise. The Wyrmling's haul counts as gold.
  const goldW = path === 'heist' ? BOT.heistGold : 0.04;
  const held = (x: Game) =>
    x.lair!.loot + onField(x).reduce((s2, e) => s2 + (e.carrying ?? 0), 0) * 0.3 + x.enemies.reduce((s2, e) => s2 + (e.hp <= 0 ? (e.carrying ?? 0) : 0), 0);
  v += (held(after) - held(g)) * goldW;
  // Progress toward a chest (one-turn lookahead can't see it otherwise): each of its guards down, and damage on an
  // unlocked chest, count toward what opening it is worth.
  for (const c of onField(g).filter((e) => e.kind === 'chest')) {
    const worth = c.points + g.tuning.chestGold * goldW;
    const ca = after.enemies.find((e) => e.id === c.id);
    if (!ca || ca.hp <= 0) continue;
    const down = guardsOf(g, c).filter((k) => !standing(after, k.id)).length;
    v += down * worth * BOT.guardShare;
    if (!chestLocked(g, c)) v += ((c.hp - ca.hp) / c.maxHp) * worth * 0.5;
  }
  // The Gorger: a hero swallowed costs the turns they're out; one cut out gets them back.
  const inside = (x: Game) => CLASSES.filter((c) => x.heroes[c].swallowed);
  v -= inside(after).filter((c) => !inside(g).includes(c)).length * BOT.swallowCost;
  v += inside(g).filter((c) => !after.heroes[c].swallowed && after.heroes[c].hp > 0).length * BOT.swallowCost;
  // A fire vent blocked: its eruptions for the rest of the game.
  for (const t of onField(g).filter((e) => e.kind === 'vent')) if (!standing(after, t.id)) v += (hitPts + 1) * Math.min(3, left / g.tuning.ventEvery) * 0.6;
  // The Trapper down: no more snares.
  for (const t of onField(g).filter((e) => e.kind === 'sharpshooter'))
    if (!standing(after, t.id)) v += (hitPts + 1) * Math.min(3, left / g.tuning.snareEvery) * 0.5;
  // The Priest down while the dragon is awake: no more healing.
  if (d && lair.awake && slayer) for (const p of onField(g).filter((e) => e.kind === 'shaman')) if (!standing(after, p.id)) v += 4;
  // The slayer's path: every point of damage on the dragon is progress toward the win.
  if (d && slayer) {
    const hp = Math.max(0, after.enemies.find((e) => e.id === d.id)?.hp ?? 0);
    v += ((d.hp - hp) * 30) / d.maxHp;
  }
  // Awake: Fire Breath every turn, so a quicker kill is worth something to any path once it's low.
  if (d && lair.awake && !slayer) {
    const hp = Math.max(0, after.enemies.find((e) => e.id === d.id)?.hp ?? 0);
    v += ((d.hp - hp) * 8) / d.maxHp;
  }
  return v;
}
