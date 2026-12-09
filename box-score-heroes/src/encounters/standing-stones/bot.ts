// How the bots value a play's effect on the Standing Stones: the Circle and the Sway, the chanters, the Druid, the
// Guardian, Moonshot and the Horned King.
import type { BotPath } from '../../content';
import type { Game } from '../../engine';
import { claimPoints, holdPoints, kingRite } from './rules';
import type { Side } from './state';

/**
 * The Standing Stones' terms for the bots (engine/bot.ts `project`). Your claim and your hold are already in the play's
 * points; the horde's Circle points are objective points, which `project` leaves out, so they count here, from the
 * horde's turn the bots see (`seen`). On top of that, looking a few turns ahead: who holds the Circle (each hold to
 * come), the Sway left in the challenger's favor, chanters down (each one's chant), the Druid down (no Rite, no ward),
 * the Guardian down, a Moonshot spoiled and the King down. The paths: 'hold' (the Circle), 'clear' (the ring and the
 * Champions; the Circle only when it claims), 'eclipse' (Champions first, then the Circle from P5).
 */
export function stonesValue(g: Game, after: Game, path: BotPath | undefined, seen: Game): number {
  const s0 = g.stones;
  const s1 = seen.stones;
  if (!s0 || !s1) return 0;
  const t = g.tuning;
  const left = Math.max(1, 12 - g.possession);
  const p = g.possession;
  const circleW = path === 'hold' ? 1.3 : path === 'clear' ? 0.7 : path === 'eclipse' ? (p < 4 ? 0.4 : p < 8 ? 1.6 : 1) : 1;
  const standing = (x: Game, id: string) => (x.enemies.find((e) => e.id === id)?.hp ?? 0) > 0;
  let v = 0;
  // The horde's Circle points on its turn (its claim and its hold).
  v -= (seen.stats.horde.objective - g.stats.horde.objective) * 0.9;
  // Who holds the Circle after the horde's turn: the holds to come (a share: it may change hands).
  const holdTerm = (x: Game) => {
    const h = x.stones!.holder;
    if (!h) return 0;
    const sign = h === 'party' ? 1 : -1;
    return sign * holdPoints(x, h as Side) * Math.min(3, left - 1) * 0.5;
  };
  v += (holdTerm(seen) - holdTerm(g)) * circleW;
  // The Sway after the horde's turn: progress toward a claim for whoever is challenging.
  // A claim is worth its points and the holds it swings (the holder's stop, the challenger's start).
  const swing = (x: Game) => claimPoints(x) + (holdPoints(x, 'party') + holdPoints(x, 'horde')) * Math.min(3, left - 1) * 0.5;
  const swayTerm = (x: Game) => {
    const st = x.stones!;
    const frac = st.sway / t.stonesSwayMax;
    if (st.holder === 'horde') return frac * swing(x) * 0.6;
    if (st.holder === 'party') return -frac * swing(x) * 0.6;
    return 0;
  };
  v += (swayTerm(seen) - swayTerm(g)) * circleW;
  // Chanters down: their chant for a couple of turns.
  const chantDown = g.enemies.filter((e) => e.kind === 'minion' && e.arrived && e.hp > 0 && !standing(after, e.id)).length;
  v += chantDown * t.stonesChant * Math.min(2, left) * 0.4 * (path === 'clear' ? 1.5 : 1);
  // The Druid down: no more Rite, and the ward never regrows.
  const dr = g.enemies.find((e) => e.kind === 'shaman' && e.arrived && e.hp > 0);
  if (dr && !standing(after, dr.id)) v += (t.stonesRiteStep * 0.4 + 1) * Math.min(4, left) * 0.5 * (path === 'hold' ? 1.4 : 1);
  // The Guardian down: the Sway is no longer halved.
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
