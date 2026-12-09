// The Tavern Brawl's rules: the floor and its items, the brawlers and the damages, Brick, the Ballad and the Bouncer
// (docs/concept-tavern-brawl.md).
import { CLASS_INFO, hordePlays, type Cls } from '../../content';
import { activeHeroes, calledHero, minion, onField, quarterOf, type Enemy, type Game, type Tuning } from '../../engine';
import type { ItemId } from './state';

/** Each item: its icon, name and what it does, in the words of the keyword it is (the term pop-ups link them). */
export const ITEMS: Record<ItemId, { icon: string; name: string; does: string; short: string }> = {
  chair: { icon: '🪑', name: 'Chair', does: 'the finisher gets Crit (+50%)', short: 'Crit' },
  mug: { icon: '🍺', name: 'Mug', does: 'heals the most hurt hero', short: 'Heal' },
  poker: { icon: '🔩', name: 'Poker', does: 'the finisher’s hits Pierce (ignore Armor)', short: 'Pierce' },
  lid: { icon: '🛡️', name: 'Pot lid', does: 'Armor on the hero the horde’s play is aimed at (it raises the stop)', short: 'Armor' },
  bottle: { icon: '🍾', name: 'Bottle', does: 'the finisher’s target is Disabled', short: 'Disable' },
  rug: { icon: '🧶', name: 'Rug', does: 'pull the rug: every enemy is Exposed for the finisher (+3 a hit)', short: 'Exposed' },
};
export const itemName = (i: ItemId) => `${ITEMS[i].icon} ${ITEMS[i].name}`;
/** An item's effect with its numbers. */
export function itemDoes(g: Game, i: ItemId): string {
  const t = g.tuning;
  if (i === 'mug') return `heals the most hurt hero ${t.brawlMugHeal}`;
  if (i === 'lid')
    return `Armor +${t.brawlLidArmor} on the hero the horde’s play is aimed at (+${Math.round(t.brawlLidArmor * (t.armorStop ?? 0) * 100)}% to the stop)`;
  return ITEMS[i].does;
}

/** The Tavern Brawl's state (set for every Tavern Brawl game). */
export const brawlOf = (g: Game) => g.brawl!;
/** The drunken brawlers standing. */
export const brawlers = (g: Game) => onField(g).filter((e) => e.kind === 'minion');
/** Brick, the rival Fighter (the top scorer): leads Haymaker, eyes the items. */
export const brick = (g: Game) => onField(g).find((e) => e.kind === 'hexer');
/** Lute, the rival Bard (the assists leader): the Ballad. */
export const lute = (g: Game) => onField(g).find((e) => e.kind === 'shaman');
/** Grog the Bouncer (the boss), from halftime. */
export const grog = (g: Game) => onField(g).find((e) => e.kind === 'bouncer');
/** The Ballad is about to play (Lute's countdown at 1): this enemy turn, unless he's hit or Disabled first. */
export const balladDue = (e: Enemy | undefined) => !!e && e.kind === 'shaman' && e.fuse === 1 && e.hp > 0 && !e.disabled;
/** The brawl is over once Grog falls: no more brawlers or items. */
export const brawlOver = (g: Game) => g.brawl?.grogDownAt !== undefined;

/** What the damages score this enemy turn: each brawler standing (twice under the Ballad), and on Hard +1 for every few. */
export function damagesPoints(g: Game, n = brawlers(g).length, ballad = !!g.brawl?.ballad) {
  if (!n) return 0;
  const t = g.tuning;
  const hard = g.difficulty === 'hard' && t.brawlHardDamages ? Math.floor(n / t.brawlHardDamages) : 0;
  return n * t.brawlDamages * (ballad ? t.brawlBalladBreaks : 1) + hard;
}

/** How many brawlers stagger in on this enemy turn: up to the room left. */
export const stepIns = (g: Game) => (brawlOver(g) ? 0 : Math.min(Math.max(0, g.tuning.brawlCap - brawlers(g).length), g.tuning.brawlStep));

/** A brawler staggering in: there at once. */
export function newBrawler(g: Game): Enemy {
  return { ...minion(`e${g.nextId++}`, g.tuning, quarterOf(g.possession), g.encounter), arrived: true, summonedThisTurn: true };
}

/** What a throw scores. */
export const throwPoints = (g: Game) => (g.difficulty === 'hard' ? g.tuning.brawlHardThrow : g.tuning.brawlThrowPoints);

/** The possession (1-based) an item is first on the floor for; Chair and Mug from tip-off. */
export function itemArrives(g: Game, i: ItemId): number {
  return arrivesWith(g.tuning, i);
}
function arrivesWith(t: Tuning, i: ItemId): number {
  return { chair: 1, mug: 1, poker: t.brawlPokerP, lid: t.brawlLidP, bottle: t.brawlBottleP, rug: t.brawlRugP }[i];
}
const ORDER: ItemId[] = ['chair', 'mug', 'poker', 'lid', 'bottle', 'rug'];
/** The items on the floor at tip-off. */
export const atTipOff = (t: Tuning) => ORDER.filter((i) => arrivesWith(t, i) <= 1);
/** The next item new to the floor, for the possession after this one, if one is due. */
export const newItemDue = (g: Game) => ORDER.find((i) => !brawlOf(g).met.includes(i) && itemArrives(g, i) <= g.possession + 2);

/** The rival who swings in the horde's called play (he eyes an item): its first striker. */
export function swinger(g: Game): Enemy | undefined {
  const c = g.call;
  if (!c) return undefined;
  const play = hordePlays(g.encounter).find((p) => p.id === c.playId);
  const i = play ? play.steps.findIndex((s) => s.kind === 'hit') : -1;
  return i >= 0 ? g.enemies.find((e) => e.id === c.actors[i] && e.hp > 0) : undefined;
}
/** The rival eyeing an item, if he's still standing. */
export const eyer = (g: Game) => (g.brawl?.eyer ? onField(g).find((e) => e.id === g.brawl!.eyer) : undefined);
/** He eyes the Chair if it's there, else the newest item. */
export function eyeItem(g: Game) {
  const b = brawlOf(g);
  const e = g.tuning.brawlHordeGrabs ? swinger(g) : undefined;
  b.eyer = e && b.floor.length ? e.id : undefined;
  b.eyed = b.eyer ? (b.floor.includes('chair') ? 'chair' : b.floor[b.floor.length - 1]) : undefined;
}

/** The hero most hurt (the Mug's), if anyone is hurt. */
export function mostHurt(g: Game) {
  return activeHeroes(g)
    .filter((h) => h.hp < h.maxHp)
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
}

/**
 * The item your finisher grabs this possession: the one you picked; by default the most useful one for this shot (the
 * Pot lid when Throw Out is called, the Mug when a hero is under half HP, then the Chair, unless the shot has Crit).
 * The default ignores which item a rival has his eye on: leaving it for him, or taking it first, is the player's call.
 * An item that would do nothing (a Mug with no one hurt, a Pot lid with no play aimed at a hero) stays on the floor.
 */
export function itemFor(g: Game, shot?: { crit?: boolean; pierce?: boolean }): ItemId | undefined {
  const b = g.brawl;
  if (!b || !b.floor.length) return undefined;
  if (b.pick === 'none') return undefined;
  if (b.pick && b.floor.includes(b.pick)) return b.pick;
  const has = (i: ItemId) => b.floor.includes(i);
  const covers = !!g.call && !!calledHero(g);
  if (g.call?.playId === 'throw-out' && has('lid') && covers) return 'lid';
  const hurt = mostHurt(g);
  if (has('mug') && hurt && hurt.hp < hurt.maxHp / 2) return 'mug';
  const armored = onField(g).some((e) => e.armor > 0 && e.kind !== 'minion');
  const useful: Record<ItemId, boolean> = {
    chair: !shot?.crit,
    poker: !shot?.pierce && armored,
    rug: onField(g).some((e) => !e.exposed),
    bottle: true,
    lid: covers,
    mug: !!hurt,
  };
  for (const i of ['chair', 'poker', 'rug', 'bottle', 'lid', 'mug'] as ItemId[]) if (has(i) && useful[i]) return i;
  return undefined;
}

/** Who finished your last play, if they can still be aimed at (Haymaker and Throw Out go after them). */
export function finisherTarget(g: Game, heroes: { cls: Cls }[]): Cls | undefined {
  const c = g.brawl?.lastFinisher;
  return c && heroes.some((h) => h.cls === c) ? c : undefined;
}

export const heroWord = (c: Cls) => `the ${CLASS_INFO[c].name}`;
