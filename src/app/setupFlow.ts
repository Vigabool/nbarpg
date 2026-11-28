import type { SeasonData } from '../data/types';
import { playerGamesInWeek } from '../engine/week';
import { CLASSES } from '../rules';
import { currentWeek, type Phase, type SaveGame } from './game';
import { smartGames } from './smartPick';

/** The setup screens before each battle, in order. */
export const SETUP_STEPS = [
  { phase: 'roster', label: 'Roster' },
  { phase: 'encounter', label: 'Encounter' },
  { phase: 'assign', label: 'Heroes' },
  { phase: 'select', label: 'Games' },
] as const satisfies readonly { phase: Phase; label: string }[];

export type SetupPhase = (typeof SETUP_STEPS)[number]['phase'];

export const isSetupPhase = (p: Phase): p is SetupPhase => SETUP_STEPS.some((s) => s.phase === p);

/**
 * Whether a done step can be reopened from the step strip. The roster is only open before the
 * first battle (between chapters it opens by itself, as the week's first step).
 */
export function canRevisit(game: SaveGame, phase: SetupPhase): boolean {
  if (!isSetupPhase(game.phase)) return false;
  const at = SETUP_STEPS.findIndex((s) => s.phase === game.phase);
  const to = SETUP_STEPS.findIndex((s) => s.phase === phase);
  if (to >= at) return false;
  return phase !== 'roster' || game.history.length === 0;
}

/**
 * Before the first battle the roster screen has already put a player on every hero, so the
 * Heroes screen has nothing to add, unless a hero's player has no game this week (then a
 * ten-day contract may be wanted). Later weeks always show it: it holds the Armory.
 */
export function skipsHeroes(game: SaveGame, data: SeasonData): boolean {
  if (game.history.length > 0) return false;
  const week = currentWeek(game, data);
  if (!week) return false;
  return CLASSES.every((c) => {
    const id = game.assignments[c];
    return id !== undefined && playerGamesInWeek(data, week, id).length > 0;
  });
}

/**
 * Fills in a Smart pick for every hero who plays this week but has no valid game picked, so the
 * Games screen opens ready for battle. Picks the player already made stay.
 */
export function withSmartPicks(game: SaveGame, data: SeasonData): SaveGame {
  const week = currentWeek(game, data);
  if (!week) return game;
  const missing = CLASSES.filter((c) => {
    const id = game.assignments[c];
    if (id === undefined) return false;
    const games = playerGamesInWeek(data, week, id);
    return games.length > 0 && !games.includes(game.gamePicks[c] ?? '');
  });
  if (missing.length === 0) return game;
  const smart = smartGames(game, data);
  const gamePicks = { ...game.gamePicks };
  for (const c of missing) if (smart[c]) gamePicks[c] = smart[c];
  return { ...game, gamePicks };
}

/** Leaves the encounter screen: on to Heroes, or straight to Games when Heroes has nothing to do. */
export function afterEncounter(game: SaveGame, data: SeasonData): SaveGame {
  return skipsHeroes(game, data) ? toGames(game, data) : { ...game, phase: 'assign' };
}

/** Opens the Games screen with a Smart pick for any hero still without a game. */
export function toGames(game: SaveGame, data: SeasonData): SaveGame {
  return withSmartPicks({ ...game, phase: 'select' }, data);
}
