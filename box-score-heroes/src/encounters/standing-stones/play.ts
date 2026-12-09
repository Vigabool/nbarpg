// The Standing Stones in the party's play: hits on the Circle work the Sway (the briar ward first, the Guardian's
// box-out), the King's blessing, and Moonshot spoiled by a hit on the Archer.
import type { Cls } from '../../content';
import { snapshot, type Enemy, type Frame, type Game } from '../../engine';
import { boxesOut, circle, claim, stonesOf, work } from './rules';

/** A hit's damage on the Circle (the ward takes it first, the Guardian halves it unless it Pierces) and on the blessed King. */
export function stonesDamage(g: Game, e: Enemy, d: number, hit: { pierce?: boolean; note: (s: string) => void }): number {
  const s = g.stones;
  if (!s) return d;
  if (e.kind === 'hornedKing' && s.holder === 'horde' && g.tuning.stonesBlessing < 1) {
    hit.note('blessed by the Circle: half damage');
    return d * g.tuning.stonesBlessing;
  }
  if (e.kind !== 'circle') return d;
  let left = Math.max(0, d);
  if (s.ward > 0 && left > 0) {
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
  if (left > 0 && boxesOut(g)) {
    if (hit.pierce && g.tuning.stonesGuardianPierce) hit.note('Pierces past the Guardian');
    else {
      left /= 2;
      hit.note('the Guardian boxes out: half');
    }
  }
  s.work += left;
  return d;
}

/** After a step: the Sway it made (counted over the play, rounded down), and a claim if it fills. */
export function stonesAfterStep(g: Game, frames: Frame[], by: Cls) {
  const s = g.stones;
  if (!s) return;
  const per = g.tuning.stonesSwayPer / (s.holder === 'party' ? Math.max(0.1, g.tuning.stonesDrain) : 1);
  const total = Math.floor(s.work / Math.max(1, per));
  const n = total - s.applied;
  if (n <= 0) return;
  s.applied = total;
  s.worker = by;
  const r = work(g, 'party', n);
  frames.push({
    game: snapshot(g),
    text: r.drained
      ? `The stones: the Sway drains ${r.from} → ${r.to} (the horde’s progress toward taking the Circle back).`
      : `The stones: the Sway ${r.from} → ${r.to} of ${g.tuning.stonesSwayMax}.`,
    side: 'party',
    actor: by,
    target: circle(g)?.id,
    tag: { ev: 'stones-sway', by: 'party', from: r.from, to: r.to, drained: r.drained },
  });
  if (r.claims) claim(g, 'party', frames, by);
}

/** The Circle never goes down; a hard enough hit on the drawing Archer spoils Moonshot. */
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

export { stonesOf, circle };
