// How the bots value a play's effect on the Standing Stones: the five stones and their Sway, the chanters, the Druid, the
// Guardian, Moonshot and the Horned King.
import type { BotPath } from '../../content';
import type { Game } from '../../engine';
import { BIG, STONES, claimPoints, heldBy, holdPoints, kingRite, swayMax } from './rules';

/**
 * The Standing Stones' terms for the bots (engine/bot.ts `project`). Your claim and your hold are already in the play's
 * points; the horde's stone points are objective points, which `project` leaves out, so they count here, from the
 * horde's turn the bots see (`seen`). On top of that, looking a few turns ahead: who holds each stone (each hold to
 * come), the Sway toward a claim on each (your attacks, the horde's), chanters down (each one's chant), the Druid down
 * (no Rite, no ward), the Guardian down, a Moonshot spoiled and the King down. The paths: 'hold' (the stones,
 * the Great Stone first), 'clear' (the ring and the Champions; the stones only when one claims), 'eclipse' (Champions
 * first, then the stones from P5).
 */
const HOLD_EDGE = Number(process.env.HOLD_EDGE ?? 1);
const PATH = Number(process.env.PATH_W ?? 1);
const NEUTRAL_OWN = Number(process.env.NEUTRAL_OWN ?? 1.2);
const NEUTRAL_THEIRS = Number(process.env.NEUTRAL_THEIRS ?? 0.5);

export function stonesValue(g: Game, after: Game, path: BotPath | undefined, seen: Game): number {
  const s0 = g.stones;
  const s1 = seen.stones;
  if (!s0 || !s1) return 0;
  const t = g.tuning;
  const left = Math.max(1, 12 - g.possession);
  const p = g.possession;
  const circleW = path === 'hold' ? 1.1 : path === 'clear' ? 1.05 : path === 'eclipse' ? (p < 4 ? 1 : p < 8 ? 1.2 : 1) : 1;
  const standing = (x: Game, id: string) => (x.enemies.find((e) => e.id === id)?.hp ?? 0) > 0;
  const turns = Math.min(8, left - 1) * 0.6;
  let v = 0;
  // The horde's stone points on its turn (its claims and its holds).
  v -= (seen.stats.horde.objective - g.stats.horde.objective) * 0.9;
  // Who holds each stone after the horde's turn: the holds to come (a share: they may change hands).
  const holdTerm = (x: Game) => {
    const st = x.stones!;
    let n = 0;
    for (const i of heldBy(st, 'party')) n += holdPoints(x, 'party', i) * turns * HOLD_EDGE;
    // The path: a held small stone is a step toward the Great Stone, which pays most and lets you push into theirs.
    const smalls = heldBy(st, 'party').filter((i) => i < BIG).length;
    if (st.owner[BIG] !== 'party') n += smalls * PATH * turns;
    for (const i of heldBy(st, 'horde')) n -= holdPoints(x, 'horde', i) * turns;
    return n;
  };
  v += (holdTerm(seen) - holdTerm(g)) * circleW;
  // The Sway on each stone after the horde's turn: progress toward a claim for whoever is challenging. A claim swings its
  // points and the holds it moves; a stone nobody holds counts for the side whose end it is (the Great Stone: nobody's).
  const swing = (x: Game, i: number) => claimPoints(x, i) + (holdPoints(x, 'party', i) + holdPoints(x, 'horde', i)) * turns;
  const swayTerm = (x: Game) => {
    const st = x.stones!;
    let n = 0;
    for (let i = 0; i < STONES; i++) {
      const frac = st.sway[i] / swayMax(x, i);
      const o = st.owner[i];
      if (o === 'horde') n += frac * swing(x, i) * 0.6;
      else if (o === 'party') n -= frac * swing(x, i) * 0.6;
      else if (i < BIG) n += frac * swing(x, i) * NEUTRAL_OWN;
      else if (i > BIG) n -= frac * swing(x, i) * NEUTRAL_THEIRS;
    }
    return n;
  };
  v += (swayTerm(seen) - swayTerm(g)) * circleW;
  // The ward torn down: each point of it is Sway the next hits will make.
  v += (after.stones!.ward - s0.ward) * 0.35 * circleW;
  // Chanters down: their chant for a couple of turns.
  const chantDown = g.enemies.filter((e) => e.kind === 'minion' && e.arrived && e.hp > 0 && !standing(after, e.id)).length;
  v += chantDown * t.stonesChant * Math.min(2, left) * 0.4 * (path === 'clear' ? 1.5 : 1);
  // The Druid down: no more Rite, and the ward never regrows.
  const dr = g.enemies.find((e) => e.kind === 'shaman' && e.arrived && e.hp > 0);
  if (dr && !standing(after, dr.id)) v += (t.stonesRiteStep * 0.4 + 1) * Math.min(4, left) * 0.5 * (path === 'hold' ? 1.4 : 1);
  // The Guardian down: the Great Stone's Sway is no longer halved.
  const gu = g.enemies.find((e) => e.kind === 'ogre' && e.arrived && e.hp > 0);
  if (gu && !standing(after, gu.id)) v += 2 * circleW;
  // A Moonshot about to fly, spoiled or its Archer down.
  const ar = g.enemies.find((e) => e.kind === 'sharpshooter' && e.arrived && e.hp > 0 && e.fuse === 1 && s0.moonTarget);
  if (ar) {
    const aa = after.enemies.find((e) => e.id === ar.id);
    if (aa && (aa.hp <= 0 || aa.fuse !== 1)) v += (t.hordeHitPoints + 1) * 0.6;
  }
  // The Horned King down: no more Rite every turn.
  const k = g.enemies.find((e) => e.kind === 'hornedKing' && e.arrived && e.hp > 0);
  if (k && !standing(after, k.id)) v += kingRite(g) * 0.3 * Math.min(4, left);
  return v;
}
