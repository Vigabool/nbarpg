// The Goblin Raid's bots: the objective term of a play's projection (engine/bot.ts `project`).
import { BOT, onField, type Enemy, type Game } from '../../engine';
import type { BotPath } from '../../content';
import { boltDamage, chargeDamage, gateOf, pushing, ramHit, riders, siegeOn, troll, wolfRaiding } from './rules';

/** Clearing the ram's crew, the siege's terms below, less the fuses about to go off (`seen`: after the horde's turn). */
export function raidValue(g: Game, after: Game, path: BotPath | undefined, seen: Game): number {
  let crewBroken = 0;
  if (!gateOf(g).breached) {
    const pushNow = pushing(g).length;
    const pushAfter = pushing(after).length;
    crewBroken = (Math.min(pushNow, 4) - Math.min(pushAfter, 4)) / 4;
  }
  let objective = crewBroken * 4;
  // The fuses are one turn ahead: a charge that would blow, or an Earthquake about to strike, counts in full.
  const fuseGiven = BOT.seeHorde ? (seen.stats.horde.fuses ?? 0) - (g.stats.horde.fuses ?? 0) : 0;
  if (g.siege) objective += siegeValue(g, after, path) - fuseGiven;
  return objective;
}

/**
 * The Goblin Raid's multi-turn terms for the bots: Sappers and the Shaman taken out stop the charges and bolts to
 * come; the Chieftain's rout stops the ram and the waves (less the berserk Troll's Rampage if it stands); the paths
 * shift the weights ('behead' and 'troll' value progress on their target, 'street' ignores the siege).
 */
function siegeValue(g: Game, after: Game, path?: BotPath): number {
  const left = Math.max(1, 12 - g.possession);
  const standing = (x: Game, id: string) => (x.enemies.find((e) => e.id === id)?.hp ?? 0) > 0;
  const gatePer = (d: number) => d / g.tuning.ramPer;
  const hitPts = g.difficulty === 'hard' && g.tuning.hardHitPoints ? g.tuning.hardHitPoints : g.tuning.hordeHitPoints;
  let v = 0;
  if (siegeOn(g) && path !== 'street') {
    // A blast every (sapperReplant) turns for the turns the gate has left, a few at most.
    for (const sp of onField(g).filter((e) => e.sapper))
      if (!standing(after, sp.id)) v += gatePer(chargeDamage(g, sp)) * Math.min(3, left / g.tuning.sapperReplant) * 0.6;
    const sh = onField(g).find((e) => e.kind === 'shaman');
    if (sh && !standing(after, sh.id)) v += gatePer(boltDamage(g, sh)) * Math.min(3, left / g.tuning.boltCharge) * 0.6;
  }
  const chief = onField(g).find((e) => e.kind === 'chieftain');
  const tr = troll(g);
  if (chief && !standing(after, chief.id)) {
    // The rout: no more ram, Rally or waves; a standing Troll Rampages for the rest of the game.
    if (siegeOn(g) && path !== 'street') v += gatePer(ramHit(g, Math.min(4, pushing(g).length))) * Math.min(6, left) * 0.5;
    if (tr && standing(after, tr.id)) v -= (hitPts + 1.5) * Math.min(6, left) * 0.5;
  }
  if (tr && chief && !standing(after, tr.id) && standing(after, chief.id)) v += 3;
  // An out-of-reach Chieftain comes in when no one else can strike: each striker down is a step toward him
  // (worth most to the plans that want the rout).
  if (chief?.aloof) {
    const strikers = onField(g).filter((e) => e.kind === 'sharpshooter' || e.kind === 'hexer' || e.kind === 'brute');
    const down = strikers.filter((e) => !standing(after, e.id)).length;
    if (down) v += (down / strikers.length) * (path === 'behead' || path === 'troll' ? 8 : 0);
  }
  // A Wolf Rider down: the gate damage or the raids it would have made, a few turns ahead.
  for (const r of riders(g)) if (!standing(after, r.id)) v += (wolfRaiding(after) ? g.tuning.wolfRaid : gatePer(g.tuning.wolfGate)) * Math.min(4, left) * 0.6;
  const progress = (e: Enemy | undefined, w: number) => {
    if (!e) return 0;
    const hp = Math.max(0, after.enemies.find((x) => x.id === e.id)?.hp ?? 0);
    return ((e.hp - hp) * w) / e.maxHp;
  };
  if (path === 'behead') v += progress(chief, 6);
  if (path === 'troll') v += progress(tr, 6) + (tr ? 0 : progress(chief, 4));
  return v;
}
