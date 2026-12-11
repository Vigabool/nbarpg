// What each game event is, as data: the engine tags every frame it writes (Frame.tag), and the recap, the possession
// summary and Horde calls read the tag, never the frame's words. So an event can be reworded freely. An encounter's own
// events are declared, with their words in the recap and summary, in its folder's tags.ts.
import type { Cls, EnemyKind } from './content';
import type { EncounterTag } from './encounters/tags';

/** Where points went, as the game's stats count them (Stats in engine/state.ts). The recap's "scoring by source" sums these. */
export interface PointSplit {
  /** The heroes: buckets, takedowns, objectives (and the destroy-the-horde or Dragonslayers bonus). */
  shots?: number;
  takedowns?: number;
  objectives?: number;
  /** The horde: hits on heroes, hero takedowns, the objective (ram, charges, Earthquake, ritual, snore), pillage and loose dead. */
  hits?: number;
  heroTakedowns?: number;
  objective?: number;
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
  | 'vigor' // the Wight (no cast, no Unholy Vigor)
  | 'drops-out' // an actor in the called play
  | 'toll' // the Troll
  | 'rampage' // the berserk Troll
  | 'charge' // a Sapper
  | 'earthquake' // the Shaman's Earthquake
  | 'chant' // the Scale Priest
  | 'snare' // the Kobold Trapper
  | 'steal' // the Wyrmling
  | 'gorger' // the Gorger
  | 'torch' // the Caravan Run's Firebrand
  | 'ballad' // the Tavern Brawl's Lute
  | 'moonshot' // the Standing Stones' Moon Archer
  | 'ward' // the Standing Stones' Thorn Druid
  | 'sweep' // the Hydra's Fen's Tail
  | 'tear'; // the Hydra's Fen's tenders

/** What Sanctuary holds back this turn. */
export type HeldWhat = 'bolt' | 'wail' | 'objective' | 'dead' | 'wolves' | 'snore' | 'digest';

/** The shared events; each encounter's own are in its folder's tags.ts (encounters/tags.ts gathers them). */
export type SharedTag =
  // ---- The party's play ----
  /** A hero's step. bucket: the finisher's bucket points; noBucket: a finisher with none; evaded: the ids of enemies whose Dodge it used. */
  | { ev: 'step'; fastBreak?: 'Crit' | 'Sure'; bucket?: number; noBucket?: boolean; evaded?: string[]; split?: PointSplit }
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
   * A horde hit on a hero. how: strike, toll, Rampage, Death Bolt, Wail, bite, springs, erupts.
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
  | { ev: 'command'; who: string; dark: boolean }
  /** The Hexer's Enervate, or the Crypt's Paralyzing Claws. */
  | { ev: 'enervate'; who: string; hero?: Cls; claws: boolean; drained: boolean; loseDodge: boolean }
  /** The Hexer's Hex (the Lair's Scorch). */
  | { ev: 'hex'; who: string; how: 'Hex' | 'Scorch' | 'Gaze'; hero?: Cls; loseDodge: boolean }
  | { ev: 'held'; what: HeldWhat; hero?: Cls }
  // ---- The end of the possession ----
  | { ev: 'end'; phase: 'possession' | 'halftime' | 'final'; bonus?: 'destroyed' | 'slain'; split?: PointSplit };

export type Tag = SharedTag | EncounterTag;

export type Ev = Tag['ev'];

/** The tag of one kind, for code that has already checked `ev`. */
export type TagOf<E extends Ev> = Extract<Tag, { ev: E }>;

/** Is this tag one of these kinds? Narrows it. */
export function isEv<E extends Ev>(t: Tag | undefined, ...evs: E[]): t is TagOf<E> {
  return !!t && (evs as Ev[]).includes(t.ev);
}

/** The point split of a tag, if it scores. */
export const splitOf = (t: Tag | undefined): PointSplit | undefined => (t && 'split' in t ? t.split : undefined);
