/**
 * Questions about the floor: who is on it, who can act, and what reduces a hit.
 */
import { CLASSES, objectKinds, short, type EnemyKind } from '../content';
import { quarterOf, type Adjustment, type Enemy, type Game } from './state';

/** An enemy's name without the Goblin Raid's "Goblin" ("Sharpshooter"), for the log's sentences. */
export const shortName = (e: Enemy) => short(e.name);
export const onField = (g: Game) => g.enemies.filter((e) => e.arrived && e.hp > 0);
export const activeHeroes = (g: Game) => CLASSES.map((c) => g.heroes[c]).filter((h) => h.benched === 0 && h.hp > 0 && !h.swallowed && !h.outside);
export const isChampion = (e: Enemy) => e.kind !== 'minion' && !isObject(e);

const adjusting = (g: Game, id: Adjustment['id']) => g.adjustment?.id === id && (g.difficulty === 'hard' || quarterOf(g.possession) === 3);

/** The enemy whose Taunt is forcing hits onto itself, if any. */
export const taunter = (g: Game) => onField(g).find((e) => e.taunts && !e.disabled);
/** Whether this enemy will evade the next hit. */
export const hasQuick = (e: Enemy) => e.quick && !e.quickUsed && !e.slowed && !e.disabled;
/** Everything that reduces a hit on this enemy. */
export const armorOf = (g: Game, e: Enemy) => e.armor + (adjusting(g, 'lead') && isChampion(e) ? 1 : 0);

/**
 * A countdown on an enemy (its `fuse`): a timed threat the horde shows a turn ahead (the Raid's Sapper charges and
 * Earthquake, the Lair's chant, snares and vents, the Caravan Run's Torch). Each enemy turn it ticks down; at 1 it goes
 * off and starts again at `every`. Returns true on the turn it goes off.
 */
export function countdown(e: Enemy, every: number): boolean {
  if ((e.fuse ?? 1) > 1) {
    e.fuse = (e.fuse ?? 1) - 1;
    return false;
  }
  e.fuse = every;
  return true;
}

let objects: Set<EnemyKind> | undefined;
/** The objects on the field (graves, the phylactery, chests, traps, charges): the kinds each encounter's cast marks `object`. Not enemies when destroying the horde. */
export function isObject(e: Enemy) {
  objects ??= objectKinds();
  return objects.has(e.kind);
}
