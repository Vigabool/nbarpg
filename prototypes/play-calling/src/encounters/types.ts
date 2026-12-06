// What an encounter is, for the engine: the hooks it calls at fixed points of the game.
import type { BotPath, Cls, Encounter } from '../content';
import type { Defense, Frame, Game } from '../engine';

/** The enemy turn as an encounter's objective sees it. */
export interface TurnCtx {
  /** The heroes off the ball (on defense). */
  off: Set<Cls>;
  defense: Defense;
  /** What the horde's play added to the ram (War Drum, Command). */
  ramBoost: number;
  frames: Frame[];
}

export interface EncounterDef {
  id: Encounter;
  /** The start of the enemy turn, before the horde's casters. Return true to end the turn there. */
  turnStart?(g: Game, frames: Frame[]): boolean | void;
  /** After the horde's casters, before its called play. */
  setups?(g: Game, frames: Frame[]): void;
  /** The encounter's own turn, after the horde's play and its other hitters: its objective. */
  objective(g: Game, t: TurnCtx): void;
  /** The bots' value of what a play did to the objective (replaces the engine's default term). `after`: the game after the party's play. */
  objectiveValue?(g: Game, after: Game, path?: BotPath): number;
  /** The final buzzer, before the last frame. */
  final?(g: Game): void;
}
