// What each game event is, as data: the engine tags every frame it writes (Frame.tag), and the recap, the possession
// summary and Horde calls read the tag, never the frame's words. So an event can be reworded freely, and a new
// encounter's events show up in the recap and summary once they're tagged.
import type { Cls, EnemyKind } from './content';

/** Where points went, as the game's stats count them (Stats in engine.ts). The recap's "scoring by source" sums these. */
export interface PointSplit {
  /** The heroes: buckets, takedowns, objectives (and the destroy-the-horde or Dragonslayers bonus). */
  shots?: number;
  takedowns?: number;
  objectives?: number;
  /** The horde: hits on heroes, hero takedowns, the objective (ram, charges, Earthquake, ritual, snore), pillage and loose dead. */
  hits?: number;
  heroTakedowns?: number;
  gate?: number;
  pillage?: number;
  breath?: number;
  traps?: number;
  gorger?: number;
  turnovers?: number;
  /** The Wolf Riders' share of gate and pillage (counted in those too). */
  wolves?: number;
}

/** Why an enemy that should act this turn doesn't: it's Disabled. */
export type DisabledWhat =
  | 'cast' // the Goblin Shaman (no cast, no War Drum)
  | 'vigor' // the Wight (no cast, no Unholy Vigor)
  | 'drops-out' // an actor in the called play
  | 'toll' // the Troll
  | 'rampage' // the berserk Troll
  | 'charge' // a Sapper
  | 'earthquake' // the Shaman's Earthquake
  | 'chant' // the Scale Priest
  | 'snare' // the Kobold Trapper
  | 'steal' // the Wyrmling
  | 'gorger'; // the Gorger

/** What Sanctuary holds back this turn. */
export type HeldWhat = 'bolt' | 'wail' | 'objective' | 'dead' | 'wolves' | 'snore' | 'digest';

export type Tag =
  // ---- The party's play ----
  /** A hero's step. bucket: the finisher's bucket points; noBucket: a finisher with none; evaded: the ids of enemies whose Dodge it used. */
  | { ev: 'step'; fastBreak?: 'Crit' | 'Sure'; bucket?: number; noBucket?: boolean; evaded?: string[]; barrier?: boolean; split?: PointSplit }
  /** An enemy (or object) goes down. who: its name; bounty: the Shaman's (or Wight's) bounty, by name. */
  | {
      ev: 'takedown';
      who: string;
      kind: EnemyKind;
      forGood?: boolean;
      bounty?: string;
      ritualBreaks?: boolean;
      routs?: boolean;
      split: PointSplit;
    }
  /** Restless Dead: a weapon kill leaves a bone pile. */
  | { ev: 'bone-pile'; who: string }
  | { ev: 'scouted' }
  | { ev: 'shot-clock' }
  /** Nobody has touches left: the party holds the ball. */
  | { ev: 'hold' }
  /** Your finisher was stopped: the horde's fast break. */
  | { ev: 'turnover'; split: PointSplit }
  // ---- The horde's turn: hits on heroes ----
  /**
   * A horde hit on a hero. how: strike, punch, Goblin Toss, toll, Rampage, Death Bolt, Wail, bite, springs, erupts.
   * dodged: the hero Dodged it (a stop, no damage).
   */
  | {
      ev: 'hit';
      who: string;
      how: string;
      hero: Cls;
      dmg: number;
      dodged?: boolean;
      heroDown?: boolean;
      slowed?: boolean;
      armor?: number;
      split?: PointSplit;
    }
  | { ev: 'firepot'; who: string; split: PointSplit }
  | { ev: 'breath'; who: string; split: PointSplit }
  // ---- The horde's called play and its setups ----
  | { ev: 'switch'; call: string }
  | { ev: 'stop'; hero: Cls; how: 'Block' | 'Steal'; call: string; chance: number }
  | { ev: 'contest'; call: string; chance: number }
  | { ev: 'fast-break' }
  | { ev: 'disabled'; who: string; what: DisabledWhat }
  | { ev: 'war-drum'; who: string }
  | { ev: 'command'; who: string; dark: boolean }
  /** The Hexer's Enervate, or the Crypt's Paralyzing Claws. */
  | { ev: 'enervate'; who: string; hero?: Cls; claws: boolean; drained: boolean; loseDodge: boolean }
  /** The Hexer's Hex (the Lair's Scorch). */
  | { ev: 'hex'; who: string; how: 'Hex' | 'Scorch'; hero?: Cls; loseDodge: boolean }
  /** The Chieftain's Rally, or a Shaman calling the pack. */
  | { ev: 'summon'; who: string; n: number; rally: boolean }
  | { ev: 'barrier'; who: string }
  | { ev: 'held'; what: HeldWhat; hero?: Cls }
  // ---- The Goblin Raid ----
  /** Damage to the gate. by: what dealt it. */
  | { ev: 'gate'; by: 'ram' | 'charge' | 'earthquake' | 'wolves'; dmg: number; gateFalls: boolean; riders?: number; split: PointSplit }
  | { ev: 'ram-stalls' }
  | { ev: 'plant'; who: string }
  | { ev: 'quake-charge'; who: string }
  | { ev: 'pillage'; goblins: number; split: PointSplit }
  | { ev: 'wolf-raid'; riders: number; split: PointSplit }
  // ---- The Crypt ----
  | { ev: 'ritual'; vigor?: number; split: PointSplit }
  | { ev: 'graves'; n: number }
  | { ev: 'raise-dead'; who: string; n: number }
  | { ev: 'absorb'; who: string; hit: number }
  | { ev: 'loose-dead'; skeletons: number; split: PointSplit }
  | { ev: 'reknit'; n: number }
  | { ev: 'wraith'; hp: number; first: boolean }
  | { ev: 'returns'; who: string; hp: number }
  | { ev: 'piles-rise'; n: number }
  // ---- The Dragon's Lair ----
  | { ev: 'noise'; total: number; parts: string; meter: number; max: number }
  | { ev: 'chant'; who: string; step: 'begins' | 'heals' | 'stirs' }
  | { ev: 'wake'; ambush: boolean }
  | { ev: 'dragon-joins' }
  | { ev: 'snare-set'; who: string }
  | { ev: 'kobold-guard'; relock: boolean }
  | { ev: 'hoard'; who: string; gold: number }
  | { ev: 'snatch'; who: string; gold: number }
  | { ev: 'snore'; split: PointSplit }
  | { ev: 'gorger'; step: 'digests' | 'swallows' | 'rears'; hero: Cls; heroDown?: boolean; split?: PointSplit }
  // ---- The end of the possession ----
  | { ev: 'end'; phase: 'possession' | 'halftime' | 'final'; bonus?: 'destroyed' | 'slain'; split?: PointSplit };

export type Ev = Tag['ev'];

/** The tag of one kind, for code that has already checked `ev`. */
export type TagOf<E extends Ev> = Extract<Tag, { ev: E }>;

/** Is this tag one of these kinds? Narrows it. */
export function isEv<E extends Ev>(t: Tag | undefined, ...evs: E[]): t is TagOf<E> {
  return !!t && (evs as Ev[]).includes(t.ev);
}

/** The point split of a tag, if it scores. */
export const splitOf = (t: Tag | undefined): PointSplit | undefined => (t && 'split' in t ? t.split : undefined);
