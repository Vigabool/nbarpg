// The Standing Stones in the party's play: hits on a stone work its Sway (the briar ward first on an attack, the Guardian's
// box-out on the Great Stone), the King's blessing, and Moonshot spoiled by a hit on the Archer.
import type { Cls } from '../../content';
import { snapshot, type Enemy, type Frame, type Game } from '../../engine';
import { BIG, STONE_NAMES, STONES, boxesOut, claim, defending, isBig, stoneEnemy, stonesOf, swayMax, work } from './rules';

/** A hit's damage on a stone (an attack: the ward takes it first, the Guardian halves it on the Great Stone unless it Pierces) and on the blessed King. */
export function stonesDamage(g: Game, e: Enemy, d: number, hit: { pierce?: boolean; note: (s: string) => void }): number {
  const s = g.stones;
  if (!s) return d;
  if (e.kind === 'hornedKing' && s.owner[BIG] === 'horde' && g.tuning.stonesBlessing < 1) {
    hit.note('blessed by the Great Stone: a quarter less damage');
    return d * g.tuning.stonesBlessing;
  }
  if (e.kind === 'shaman' && s.ward > 0) {
    // Hits on the Druid tear the briar ward first; what's left of the hit lands on him.
    const took = Math.min(s.ward, Math.round(d));
    s.ward -= took;
    hit.note(s.ward > 0 ? `the briar ward takes ${took} (${s.ward} left)` : `the briar ward takes ${took} and is torn away`);
    if (s.ward === 0) {
      s.wardTorn += 1;
      e.fuse = g.tuning.stonesBriarRegrow;
    }
    return d - took;
  }
  if (e.kind !== 'circle' || e.stone === undefined) return d;
  const i = e.stone;
  let left = Math.max(0, d);
  // The ward guards the stones against an attack, not your own defense.
  if (isBig(i) && !defending(s, i) && s.ward > 0 && left > 0) {
    const took = Math.min(s.ward, Math.round(left));
    s.ward -= took;
    left -= took;
    hit.note(s.ward > 0 ? `the briar ward takes ${took} (${s.ward} left)` : `the briar ward takes ${took} and is torn away`);
    if (s.ward === 0) {
      s.wardTorn += 1;
      const dr = g.enemies.find((x) => x.kind === 'shaman' && x.arrived && x.hp > 0);
      if (dr) dr.fuse = g.tuning.stonesBriarRegrow;
    }
  }
  if (left > 0 && boxesOut(g, i)) {
    if (hit.pierce && g.tuning.stonesGuardianPierce) hit.note('Pierces past the Guardian');
    else {
      left /= 2;
      hit.note('the Guardian boxes out: half');
    }
  }
  s.work[i] += left;
  return d;
}

/** After a step: the Sway it made on each stone (counted over the play, rounded down), and a claim if one fills. */
export function stonesAfterStep(g: Game, frames: Frame[], by: Cls) {
  const s = g.stones;
  if (!s) return;
  for (let i = 0; i < STONES; i++) {
    if (!s.work[i]) continue;
    // Defending a stone you hold works at the drain rate.
    const per = g.tuning.stonesSwayPer / (defending(s, i) ? Math.max(0.1, g.tuning.stonesDrain) : 1);
    // One possession can make only part of a stone's Sway (stonesPlayCap): a claim from nothing takes two, so the horde
    // gets a turn between. Draining a stone you hold is not capped.
    const cap = defending(s, i) ? Infinity : Math.max(1, Math.floor(swayMax(g, i) * g.tuning.stonesPlayCap));
    const total = Math.min(cap, Math.floor(s.work[i] / Math.max(1, per)));
    const n = total - s.applied[i];
    if (n <= 0) continue;
    s.applied[i] = total;
    if (n >= s.workMax) {
      s.worker = by;
      s.workMax = n;
    }
    const r = work(g, 'party', i, n);
    frames.push({
      game: snapshot(g),
      text: r.drained
        ? `The ${STONE_NAMES[i]}: the horde’s Sway drains ${r.from} → ${r.to}.`
        : `The ${STONE_NAMES[i]}: the Sway ${r.from} → ${r.to} of ${swayMax(g, i)}.`,
      side: 'party',
      actor: by,
      target: stoneEnemy(g, i)?.id,
      tag: { ev: 'stones-sway', by: 'party', stone: i, from: r.from, to: r.to, drained: r.drained },
    });
    if (r.claims) claim(g, 'party', i, frames, by);
  }
}

/** A stone never goes down; a hard enough hit on the drawing Archer spoils Moonshot. */
export function stonesAfterHit(g: Game, e: Enemy, dealt: number, note: (s: string) => void) {
  if (e.kind === 'circle') {
    e.hp = e.maxHp;
    return;
  }
  const s = g.stones;
  if (s && e.kind === 'sharpshooter' && e.fuse === 1 && s.moonTarget && dealt >= g.tuning.stonesMoonBreak) {
    e.fuse = g.tuning.stonesMoonEvery;
    s.moonTarget = undefined;
    s.moonSpoiled += 1;
    note(`the ${e.name}’s Moonshot is spoiled`);
  }
}

/** The Moonshot about to be loosed this enemy turn, if any. */
export const moonDrawn = (g: Game) => {
  const a = g.enemies.find((e) => e.kind === 'sharpshooter' && e.arrived && e.hp > 0);
  return a && a.fuse === 1 && g.stones?.moonTarget ? a : undefined;
};

export { stonesOf };
