/** The Goblin Raid's helpers: the ram and its crew, the gate, the siege's fuses, the Troll and the Wolf Riders. */
import { onField, tm, type Enemy, type Game } from '../../engine';
import type { EnemyKind } from '../../content';

export const crew = (g: Game) => onField(g).filter((e) => e.kind === 'minion' && e.onObjective);
/** Goblins actually pushing the ram this turn. */
export const pushing = (g: Game) => crew(g).filter((e) => !e.stripped);
/** What the ram hits the gate for with this many goblins pushing: each of the first four pushes a quarter of the hit, each extra adds 1. */
export function ramHit(g: Game, pushers: number, boost = 0): number {
  if (pushers <= 0) return 0;
  pushers = Math.min(pushers, g.tuning.ramCap);
  const full = g.siege!.ramBase + boost + g.siege!.ramBonus;
  return Math.max(1, Math.round((full * Math.min(pushers, 4)) / 4)) + Math.max(0, pushers - 4);
}
/** The Goblin Raid's Troll, standing. */
export const troll = (g: Game) => onField(g).find((e) => e.troll);
/** The charges planted at the gate (each blows on the next enemy turn). */
export const charges = (g: Game) => onField(g).filter((e) => e.kind === 'charge');
/** The siege's fuses still matter: the gate stands and the army hasn't routed. */
/** The city gate (the Goblin Raid's own state). */
export const gateOf = (g: Game) => g.siege!.gate;
export const siegeOn = (g: Game) => !!g.siege && !g.siege.gate.breached && !g.siege.routed;
/** What a charge or the Shaman's Earthquake would deal to the gate. */
export const chargeDamage = (g: Game, sapper: Enemy) => Math.round(g.tuning.chargeGate * tm(sapper.tier ?? 'average'));
export const boltDamage = (g: Game, shaman: Enemy) => Math.round(g.tuning.boltGate * tm(shaman.tier ?? 'average'));
/** The points a hit on the gate scores: 1 per ramPer of damage (counting what's already been dealt), +breachBonus if it falls. */
export const gatePoints = (g: Game, d: number) => {
  const dd = Math.min(d, gateOf(g).hp);
  return (
    Math.floor((gateOf(g).dmg + dd) / g.tuning.ramPer) - Math.floor(gateOf(g).dmg / g.tuning.ramPer) + (dd >= gateOf(g).hp && dd > 0 ? g.tuning.breachBonus : 0)
  );
};
export const freeGoblins = (g: Game) => onField(g).filter((e) => e.kind === 'minion' && !e.onObjective);
/** The Wolf Riders on the field and able to ride (not Disabled). */
export const riders = (g: Game) => onField(g).filter((e) => e.kind === 'wolf' && !e.disabled);
/** What the Wolf Riders do this enemy turn: torch the gate while it stands and the army holds, otherwise raid. */
export const wolfRaiding = (g: Game) => gateOf(g).breached || !!g.siege?.routed;
/** The Goblin Raid: whether the Chieftain Rallies this enemy turn (every other turn); on the others he Commands. */
export const siegeRally = (g: Game) => !!g.siege && (g.siege.chieftainTurns + 1) % 2 === 0;

/** The horde's strikers who come and fall before the out-of-reach Chieftain is called. */
export const HITTERS: EnemyKind[] = ['sharpshooter', 'hexer', 'brute'];
