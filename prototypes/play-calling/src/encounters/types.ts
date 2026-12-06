// What an encounter is, for the engine: the hooks it calls at fixed points of the game.
import type { BotPath, Cls, Encounter } from '../content';
import type { Defense, Enemy, Frame, Game, Tuning } from '../engine';

/** The enemy turn as an encounter's objective sees it. */
export interface TurnCtx {
  /** The heroes off the ball (on defense). */
  off: Set<Cls>;
  defense: Defense;
  /** What the horde's play added to the ram (War Drum, Command). */
  ramBoost: number;
  frames: Frame[];
}

/** A Champion as the week's data gives it (WeekData's champions). */
export interface ChampionSource {
  hp: number;
  boss?: boolean;
}

export interface EncounterDef {
  id: Encounter;
  // ---- Setup (newGame) ----
  /** Added to the game's dice seed, so each encounter rolls its own. */
  seedSalt?: number;
  /** Adjust a Champion once the engine has made it (HP, Armor, points, traits, fuses). `mult`: the difficulty's. */
  champion?(e: Enemy, c: ChampionSource, t: Tuning, mult: number): void;
  /** When the Champions that aren't openers or the boss arrive (sets each one's quarter). */
  quarters?(rest: Enemy[], t: Tuning): void;
  /** The encounter's own pieces on the floor (objects, traps, late arrivals), after the minions. */
  addEnemies?(ctx: { enemies: Enemy[]; seed: number; tuning: Tuning; enc: Encounter; newId: () => string }): void;
  /** The encounter's own state on the Game (the Dragon's Lair: `lair`). */
  initialState?(t: Tuning): Partial<Game>;
  /** An enemy takes the floor (each quarter's arrivals). */
  onArrive?(g: Game, e: Enemy): void;
  // ---- The enemy turn ----
  /** The start of the enemy turn, before the horde's casters. Return true to end the turn there. */
  turnStart?(g: Game, frames: Frame[]): boolean | void;
  /** After the horde's casters, before its called play. */
  setups?(g: Game, frames: Frame[]): void;
  /** The encounter's own turn, after the horde's play and its other hitters: its objective. */
  objective(g: Game, t: TurnCtx): void;
  /** The bots' value of what a play did to the objective (replaces the engine's default term). `after`: the game after the party's play. */
  objectiveValue?(g: Game, after: Game, path?: BotPath): number;
  // ---- The end ----
  /** An outright win at the end of a possession (the Dragon's Lair: the dragon slain): the final line's words, or undefined. */
  wonOutright?(g: Game): string | undefined;
  /** The final buzzer, before the last frame. */
  final?(g: Game): void;
}
