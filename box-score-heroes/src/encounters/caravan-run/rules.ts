// The Caravan Run's rules: the wagon, the road, the Ford, the Torch and the Captain's whistle (docs/concept-caravan-run.md).
import { minion, onField, quarterOf, type Enemy, type Game } from '../../engine';

/** The wagon (set for every Caravan Run game). */
export const wagonOf = (g: Game) => g.wagon!;
/** The raiders standing in the road. */
export const raiders = (g: Game) => onField(g).filter((e) => e.kind === 'minion');
/** The Ogre, standing on the bridge. */
export const ogre = (g: Game) => onField(g).find((e) => e.kind === 'fordOgre');
/** The Firebrand, with his torch (his countdown: 1 means it's lit and he throws it on this enemy turn). */
export const firebrand = (g: Game) => onField(g).find((e) => e.kind === 'shaman');
/** The Bandit Captain, who whistles up raiders. */
export const captain = (g: Game) => onField(g).find((e) => e.kind === 'hexer');
/** A lit torch: thrown at the wagon on this enemy turn unless a hit knocks it away first. */
export const torchLit = (e: Enemy | undefined) => !!e && e.kind === 'shaman' && e.fuse === 1 && e.hp > 0;

/** Why the wagon can't roll now, or undefined if the road is clear. */
export function blocked(g: Game): 'city' | 'ford' | 'raiders' | undefined {
  const w = g.wagon;
  if (!w || w.inCity) return 'city';
  if (ogre(g)) return 'ford';
  if (raiders(g).length) return 'raiders';
  return undefined;
}

/** What the stalled raiders score this enemy turn: wagonStall each, and on Hard +1 for every wagonHardStall of them. */
export function stallPoints(g: Game, n = raiders(g).length) {
  if (!n || g.wagon?.inCity) return 0;
  const hard = g.difficulty === 'hard' && g.tuning.wagonHardStall ? Math.floor(n / g.tuning.wagonHardStall) : 0;
  return n * g.tuning.wagonStall + hard;
}
/** What the Ogre scores for holding the bridge this enemy turn. */
export const fordPoints = (g: Game) => (ogre(g) && !g.wagon?.inCity ? (g.difficulty === 'hard' ? g.tuning.wagonHardFord : g.tuning.wagonFord) : 0);

/** What a roll would score now: the miles, and the arrival bonus if it reaches the city. */
export function rollValue(g: Game): { miles: number; pts: number; arrives: boolean } {
  const w = wagonOf(g);
  const miles = Math.min(w.city, w.miles + g.tuning.wagonSpeed) - w.miles;
  const arrives = w.miles + miles >= w.city;
  return { miles, pts: miles * g.tuning.wagonMilePoints + (arrives ? g.tuning.wagonArrival : 0), arrives };
}

/** Room in the road: raiders step in only up to its cap. */
export const roadRoom = (g: Game) => Math.max(0, g.tuning.wagonRoadCap - raiders(g).length);

/** How many raiders step into the road on this enemy turn: the leg's count, up to the room left (the Captain's whistle is counted by the caller). */
export function stepIns(g: Game): number {
  const t = g.tuning;
  return Math.min(roadRoom(g), [t.wagonStepQ1, t.wagonStepQ2, t.wagonStepQ3, t.wagonStepQ4][quarterOf(g.possession) - 1] ?? 0);
}

/** A raider stepping into the road: there at once. */
export function newRaider(g: Game): Enemy {
  return { ...minion(`e${g.nextId++}`, g.tuning, quarterOf(g.possession), g.encounter), arrived: true, summonedThisTurn: true };
}
