// What an encounter is, for the engine: the hooks it calls at fixed points of the game.
import type { BotPath, Cls, Encounter, EnemyInfo, EnemyKind, HordePlay, Move, Plan } from '../content';
import type { Adjustment, Defense, Enemy, Frame, Game, HordeCall, Tuning } from '../engine';
import type { TagOf } from '../events';
import type { PickWeights } from '../setup/picks';
import type { WeekData } from '../week';

/** The enemy turn as an encounter's objective sees it. */
export interface TurnCtx {
  /** The heroes off the ball (on defense). */
  off: Set<Cls>;
  defense: Defense;
  /** What the horde's play added to the ram (Command). */
  ramBoost: number;
  frames: Frame[];
}

/** A Champion as the week's data gives it (WeekData's champions). */
/** A takedown's points, words and recap facts, which an encounter's onTakedown can add to. */
export interface TakedownNote {
  pts: number;
  text: string;
  ko: { forGood?: boolean; bounty?: string; ritualBreaks?: boolean; routs?: boolean };
}

export interface ChampionSource {
  hp: number;
  damage: number;
  boss?: boolean;
}

export interface EncounterDef {
  /** The minions' HP (the Lair's kobolds), when it isn't the goblins'. */
  minionHp?: (t: Tuning) => number;
  /** The Hexer's setup by its name here (the Lair's Firecaller Scorches). */
  hexName?: TagOf<'hex'>['how'];
  id: Encounter;
  // ---- Setup (newGame) ----
  /** Added to the game's dice seed, so each encounter rolls its own. */
  seedSalt?: number;
  /** Smart pick's weights for this encounter, over the shared PICK_WEIGHTS (setup/picks.ts `pickWeightsFor`). */
  pickWeights?: Partial<PickWeights>;
  /** Adjust a Champion once the engine has made it (HP, Armor, points, traits, fuses). `mult`: the difficulty's. */
  champion?(e: Enemy, c: ChampionSource, t: Tuning, mult: number): void;
  /** Champions the encounter adds to the week's (the Goblin Raid's other Sappers, one a quarter). */
  moreChampions?(champs: Enemy[], t: Tuning, newId: () => string): void;
  /** The Champion kinds there from tip-off, before the quarter script (all three encounters: the Shaman and the Hexer). */
  openers?: EnemyKind[];
  /** When the Champions that aren't openers or the boss arrive (sets each one's quarter; default: all at tip-off). */
  quarters?(rest: Enemy[], t: Tuning): void;
  /** The boss's quarter (default 1; the Crypt's Lich: 99, it only comes from the Necromancer at halftime). */
  bossQuarter?: number;
  /** How many minions the week brings (default: the teams' goblins, 1 per 40 opposing points). */
  minionCount?(teams: { pts: number; goblins: number }[], t: Tuning): number;
  /** All the minions are there from tip-off (the Crypt's skeletons), instead of three waves. */
  minionsAtTipOff?: boolean;
  /** Fields every minion gets (the Crypt's skeletons are undead). */
  minionFields?: Partial<Enemy>;
  /** What a minion's takedown scores (default 1). */
  minionPoints?(t: Tuning): number;
  /** Whether a minion takes up the objective as it arrives (the Goblin Raid's ram, while it has room; the Crypt's skeletons all stand guard). */
  minionOnObjective?(g: Game, e: Enemy): boolean;
  /** Before each quarter's arrivals (`q`: the quarter): the encounter may call an enemy early. */
  beforeArrivals?(g: Game, q: number): void;
  /** The encounter's own pieces on the floor (objects, traps, late arrivals), after the minions. */
  addEnemies?(ctx: { enemies: Enemy[]; champs: Enemy[]; seed: number; tuning: Tuning; enc: Encounter; newId: () => string }): void;
  /** The encounter's own state on the Game (the Dragon's Lair: `lair`). */
  initialState?(t: Tuning, week: WeekData): Partial<Game>;
  /** An enemy takes the floor (each quarter's arrivals). */
  onArrive?(g: Game, e: Enemy): void;
  // ---- The horde's call ----
  /** The kinds that can act in a step of a horde play, in order of preference (default: the step's own). */
  stepActors?(g: Game, s: HordePlay['steps'][number]): EnemyKind[];
  /** A helper on an optional pass steps in when the play's attacker is missing (the Goblin Raid, the Dragon's Lair). */
  standIns?: boolean;
  /** After the horde calls its play (the Goblin Raid: a Chieftain called as the finisher comes into reach). */
  onHordeCall?(g: Game): void;
  /** Out of the fight for now (the Dragon's Lair's sleeping dragon): in no horde play, and only hit on purpose. */
  dormant?(e: Enemy): boolean;
  /** A dormant enemy that a move that hits everyone ('all') still reaches (the Standing Stones' stones). */
  areaHits?(e: Enemy): boolean;
  /** Words for the destroy-the-horde ending: what happened, and why the game ends (default: "the horde is destroyed", "no one left and no one coming"). */
  destroyedText?: { what: string; why: string };
  // ---- The party's play ----
  /** Words for Sanctuary's effect in this encounter (default: the objective is frozen). */
  sanctuaryText?(g: Game): string | undefined;
  /** Out of reach: every hit on it misses, and Taunt doesn't touch it (the Goblin Raid's aloof Chieftain). */
  outOfReach?(g: Game, e: Enemy): boolean;
  /** Shrugs off Taunt and Disable: the reason, in a word (the Goblin Raid's berserk Troll: 'Berserk'). */
  statusProof?(g: Game, e: Enemy): string | undefined;
  /** Never a split's or a multi-target move's extra target (its objects, the warded Necromancer, the Chieftain out of reach). */
  splitSkips?(g: Game, e: Enemy): boolean;
  /** Who a Split's automatic second target should be, when the primary is `primary`: a negative number puts `a` first. Without it: the objective's, then the lowest HP. (A player's own picks always win.) */
  splitOrder?(g: Game, primary: Enemy, a: Enemy, b: Enemy): number;
  /** An enemy that area moves and stray finishers skip (the Dragon's Lair: a guarded chest). */
  locked?(g: Game, e: Enemy): boolean;
  /** Why a hit can't land on this enemy (the note), or undefined. */
  guarded?(g: Game, e: Enemy, hit: { fire: boolean; holy: boolean; spell: boolean; note: (s: string) => void }): string | undefined;
  /** A played step strikes an enemy (not in the builder's preview). */
  onStruck?(g: Game, e: Enemy, by: Cls, note: (s: string) => void): void;
  /** A hit's damage, before it's rounded and dealt. */
  /** This encounter has holy damage (the Crypt: a Cleric hit, or a Blessed finisher). */
  holy?: boolean;
  /** A multiplier on a strike before Exposed, Crit and Armor (the Crypt: holy ×1.5 against the dead). */
  strikeMult?(g: Game, e: Enemy, hit: { fire: boolean; holy: boolean; spell: boolean }): number;
  /** Follow-ups once a single-hit move has struck its targets (the Crypt: Smite arcs to the next skeleton). */
  afterStrike?(
    g: Game,
    m: Move,
    res: { x: Enemy; d: number }[],
    ctx: { hit: (e: Enemy, dmg: number) => number; roles: Record<string, 'split' | 'arc'>; note: (s: string) => void },
  ): void;
  /** `primary`: the hit is on the step's main target (not a spread or split hit). */
  damageTo?(
    g: Game,
    e: Enemy,
    d: number,
    hit: { fire: boolean; holy: boolean; spell: boolean; pierce?: boolean; primary?: boolean; note: (s: string) => void },
  ): number;
  /** A hit that dealt damage. Returns true if it provokes the encounter's reprisal (see afterStep). */
  afterHit?(g: Game, e: Enemy, dealt: number, by: Cls, note: (s: string) => void): boolean | void;
  /** A step that scored, before its takedowns are swept. `deals`: it dealt damage. */
  afterScoredStep?(g: Game, m: Move, deals: boolean): void;
  /** After a scoring step's takedowns. `provoked`: a hit's afterHit returned true (the Goblin Raid's toll). */
  afterStep?(g: Game, frames: Frame[], step: { by: Cls; fin: boolean; provoked: boolean }): void;
  /** The finisher shoots (in previews too): a buff the encounter adds to it, and its words (the Tavern Brawl's items). */
  onShot?(g: Game, cls: Cls, parts: string[], shot: { crit: boolean; pierce: boolean }): Partial<{ crit: boolean; pierce: boolean; sure: boolean }> | void;
  /** The hero who finished the play. */
  onFinisher?(g: Game, cls: Cls): void;
  /** A takedown the encounter turns into something else (the Crypt's bone piles): does it, and returns true to stop there. */
  downInstead?(g: Game, e: Enemy, by: Cls, frames: Frame[], rec: boolean): boolean;
  /** Its takedown provokes the horde's Hunt, like a crew takedown (the Goblin Raid's Sappers and charges). */
  provokesHunt?(e: Enemy): boolean;
  /** The encounter's own takedown (objects, a boss): do its stats, return the log's words; undefined if it isn't one. */
  takedownOf?(g: Game, e: Enemy, by: Cls, pts: number): string | undefined;
  /** What any takedown also does in this encounter: returns words to add to the log line (or ''). */
  /** After a takedown's own scoring: the encounter's word on it (the Crypt's ritual, Wraith, phylactery and the Wight's bounty; the Raid's rout). */
  onTakedown?(g: Game, e: Enemy, by: Cls, k: TakedownNote): void;
  afterTakedown?(g: Game, e: Enemy, by: Cls): string;
  // ---- The enemy turn ----
  /** The start of the enemy turn, before the horde's casters. Return true to end the turn there. */
  turnStart?(g: Game, frames: Frame[]): boolean | void;
  /** After the horde's casters, before its called play. */
  setups?(g: Game, frames: Frame[]): void;
  /** After the horde's called play, before the objective (the Crypt: the Death Bolt, the Wail, the Shambling Mass). */
  afterCall?(g: Game, t: TurnCtx): void;
  /** The encounter's own turn, after the horde's play and its other hitters: its objective. */
  /** The horde's Command and Enervate by their names here (the Crypt: Dark Command, the Ghoul's Paralyzing Claws). */
  commandName?: string;
  enervateName?: string;
  /** Who can't strike in a horde play's hit (the Goblin Raid's Chieftain); `midTurn`: a switch during the enemy turn. Default: a sleeping enemy. */
  holdsBack?(g: Game, midTurn: boolean): (e: Enemy) => boolean;
  /** The horde hunts the top scorer in the second half, with huntStar on (the Goblin Raid). */
  hunts?: boolean;
  /** The horde's Command adds to the next hit only, not the objective (the Goblin Raid's ram). */
  commandHitOnly?: boolean;
  /** A Command the encounter holds back (the Goblin Raid: the Chieftain on the turns he Rallies). */
  commandHeld?(g: Game, actor: Enemy): boolean;
  /** A horde play's target by a rule of the encounter's own ('finisher'), among the heroes it can aim at; undefined: the default. */
  heroTarget?(g: Game, rule: HordePlay['target'], heroes: { cls: Cls }[]): Cls | undefined;
  /** A step kind of the encounter's own in the horde's play (the Tavern Brawl's Throw Out). */
  hordeStep?(g: Game, kind: HordePlay['steps'][number]['kind'], actor: Enemy, call: HordeCall, frames: Frame[]): void;
  /** The actor's strike is Sure: Dodge doesn't avoid it (the Standing Stones' Gore). */
  strikeSure?(g: Game, actor: Enemy): boolean;
  /** Added to an actor's strike (the Goblin Raid's Chieftain: chiefBonus). */
  strikeBonus?(g: Game, actor: Enemy): number;
  /**
   * The end of every possession, before statuses clear (the Crypt: wounded skeletons reknit, bone piles rise). It may
   * return what to tell once the Champions' returns are told (the Crypt: the piles reassemble).
   */
  endOfPossession?(g: Game, frames: Frame[]): void | (() => void);
  /** A Champion due back that the encounter brings back its own way (the Crypt's Wraith): does it and returns true. */
  returns?(g: Game, e: Enemy, frames: Frame[]): boolean;
  /** Halftime, before the locker room (the Crypt: the ritual completes and the Lich rises; the graves sink). */
  atHalftime?(g: Game): void;
  /** The horde's halftime adjustment when it isn't protecting a lead (default: Dig in). `mild`: Normal. */
  adjustment?(g: Game, mild: boolean): Adjustment | undefined;
  objective(g: Game, t: TurnCtx): void;
  /** The bots' value of what a play did to the objective (replaces the engine's default term). `after`: the game after the party's play. */
  objectiveValue?(g: Game, after: Game, path: BotPath | undefined, seen: Game): number;
  // ---- The end ----
  /** An outright win at the end of a possession (the Dragon's Lair: the dragon slain): the final line's words, or undefined. */
  wonOutright?(g: Game): string | undefined;
  /** The final buzzer, before the last frame. */
  final?(g: Game): void;
}

/** An encounter's words and plays, apart from its rules: data only, so content.ts can read it without the engine. */
/**
 * An encounter's words and plays: the one entry its folder's content.ts exports. `content.ts` lists these (ENCOUNTER_LIST),
 * and the encounter's id (the `Encounter` union), its bots' plans (PLANS) and their paths (BotPath) all come from it.
 */
export interface EncounterContent<Id extends string = string, Path extends string = string> {
  /** Its id, as weeks, saves and the other registries (encounters/index.ts, encounters/ui.ts) name it. */
  id: Id;
  /** The bots' plans for it (the reference run and the simulators play them), each with its bot path. */
  plans: Plan<Id, Path>[];
  /** Its horde's Champions: the boss and the role Champions' scale (setup/horde.ts builds them from the week's games). */
  horde: EncounterHorde;
  /** Its cast: every enemy kind it uses, named and described (a kind left out falls back to a neutral role, ENEMY_INFO). */
  info: Partial<Record<EnemyKind, EnemyInfo>>;
  /** The horde's plays, in priority order. */
  plays: HordePlay[];
  /** The suggested book a new game of it starts on. */
  playbook: string[];
  /** A move's action in its words, where the move works differently there. */
  actions?: Record<string, string>;
  /** A move's pass in its words, where it differs (the Crypt's Guide also Blesses). */
  enablers?: Record<string, string>;
  /** The Guided pass in a word or two on move cards, when it means more here (the Crypt: Guided + Blessed). */
  guidedShort?: string;
  /** Added to the fire moves' action (in the Lair, dragonkin take half). */
  fireNote?: string;
  /** Its words on screen and in the log. Its minions' word is its cast's `minion` (Goblin, Skeleton, Kobold). */
  words: EncounterWords;
  /** A damage multiplier shown on move cards (the Crypt: holy damage from the Cleric and fire ×1.5 against the dead). */
  bonusDamage?: { v: string; cls: Cls; clsCap: string; moves: string[]; movesCap: string };
  /** An extra badge on a move's card here, by move id (the Crypt's Smite: 3 arc kills). */
  moveBadges?: Record<string, { v?: string; cap: string }>;
}

/**
 * The Champions an encounter's week brings. The five role Champions are the same in every encounter (each hero's
 * opponent, by the shared rules in src/rules/horde.json and monsters.json); the encounter scales them and names its boss.
 */
export interface EncounterHorde {
  /**
   * The boss: the best opposing performance this week, as this enemy kind. Its HP and damage by tier (cold, average,
   * good, great, elite), at the tier that performance earns as any role Champion.
   */
  boss: { kind: EnemyKind; hp: TierStats; damage: TierStats };
  /** The role Champions' HP and damage, times this (default 1). */
  statScale?: { hp: number; damage: number };
}
/** A number for each tier: cold, average, good, great, elite. */
export type TierStats = [number, number, number, number, number];

export interface EncounterWords {
  /** Its name ("The Crypt"), and in a sentence ("the Crypt"). */
  name: string;
  nameIn: string;
  /** The word its enemies' names start with, left off where a short name fits ("Goblin ": the Chieftain). */
  namePrefix?: string;
  /** What its minions do, on the plan's minion card ("crew the ram"). */
  minionJob: string;
  /** The ? help's name for the minions' panel (default "Minions"). */
  minionsLabel?: string;
  /** Where arriving minions go, in the wave banner ("to the ram"), when they take up the objective there. */
  toObjective?: string;
  /** A minion on the objective, in the screen reader's words for its button ("on the ram"). */
  onObjective?: string;
  /** The log's words for the objective's points and the minions' own points (ram and pillage). */
  objective: string;
  minionScore: string;
}
