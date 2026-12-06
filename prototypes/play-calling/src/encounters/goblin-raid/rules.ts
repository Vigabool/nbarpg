/** The Goblin Raid's helpers: the ram and its crew, the gate, the siege's fuses, the Troll, the Shaman's cast and the Wolf Riders. */
import { onField, tm, type Enemy, type Game } from '../../engine';
import type { EnemyKind } from '../../content';

export const crew = (g: Game) => onField(g).filter((e) => e.kind === 'goblin' && e.onRam);
/** Goblins actually pushing the ram this turn. */
export const pushing = (g: Game) => crew(g).filter((e) => !e.stripped);
/** What the ram hits the gate for with this many goblins pushing: each of the first four pushes a quarter of the hit, each extra adds 1. */
export function ramHit(g: Game, pushers: number, boost = 0): number {
  if (pushers <= 0) return 0;
  pushers = Math.min(pushers, g.tuning.ramCap);
  const full = g.ramBase + boost + g.ramBonus + warDrum(g);
  return Math.max(1, Math.round((full * Math.min(pushers, 4)) / 4)) + Math.max(0, pushers - 4);
}
/** The Goblin Raid's Troll, standing. */
export const troll = (g: Game) => onField(g).find((e) => e.troll);
/** The charges planted at the gate (each blows on the next enemy turn). */
export const charges = (g: Game) => onField(g).filter((e) => e.kind === 'charge');
/** The siege's fuses still matter: the gate stands and the army hasn't routed. */
export const siegeOn = (g: Game) => !!g.siege && !g.gate.breached && !g.siege.routed;
/** What a charge or the Shaman's Earthquake would deal to the gate. */
export const chargeDamage = (g: Game, sapper: Enemy) => Math.round(g.tuning.chargeGate * tm(sapper.tier ?? 'average'));
export const boltDamage = (g: Game, shaman: Enemy) => Math.round(g.tuning.boltGate * tm(shaman.tier ?? 'average'));
/** The points a hit on the gate scores: 1 per ramPer of damage (counting what's already been dealt), +breachBonus if it falls. */
export const gatePoints = (g: Game, d: number) => {
  const dd = Math.min(d, g.gate.hp);
  return Math.floor((g.gate.dmg + dd) / g.tuning.ramPer) - Math.floor(g.gate.dmg / g.tuning.ramPer) + (dd >= g.gate.hp && dd > 0 ? g.tuning.breachBonus : 0);
};
export const freeGoblins = (g: Game) => onField(g).filter((e) => e.kind === 'goblin' && !e.onRam);
/** War Drum: the ram hits +2 while the Shaman stands and isn't Disabled. */
export const warDrum = (g: Game) => (onField(g).some((e) => e.barrier && !e.disabled) ? 2 : 0);
/** What the Shaman will cast on the enemy turn: Call the Pack when fewer than 4 goblins are on the ram, otherwise the Barrier (if it isn't already up). */
export function shamanCast(g: Game): 'pack' | 'barrier' | null {
  const shaman = onField(g).find((e) => e.barrier);
  if (!shaman || shaman.disabled) return null;
  // Goblins knocked loose or Pinned still count as crew, so defense doesn't trigger reinforcements.
  if (!g.gate.breached && crew(g).length < 4) return 'pack';
  return g.barrierUp ? 'pack' : 'barrier';
}
/** The Wolf Riders on the field and able to ride (not Disabled). */
export const riders = (g: Game) => onField(g).filter((e) => e.kind === 'wolf' && !e.disabled);
/** What the Wolf Riders do this enemy turn: torch the gate while it stands and the army holds, otherwise raid. */
export const wolfRaiding = (g: Game) => g.gate.breached || !!g.siege?.routed;
/** The Goblin Raid: whether the Chieftain Rallies this enemy turn (every other turn); on the others he Commands. */
export const siegeRally = (g: Game) => !!g.siege && (g.chieftainTurns + 1) % 2 === 0;

/** The horde's strikers who come and fall before the out-of-reach Chieftain is called. */
export const HITTERS: EnemyKind[] = ['sharpshooter', 'hexer', 'brute'];
