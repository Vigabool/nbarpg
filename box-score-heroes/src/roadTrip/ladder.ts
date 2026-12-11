import type { Difficulty } from '../engine';

// The Classic Road Trip's fixed ladder: one Headliner per Week, 16 Weeks in four Legs (docs/spec-road-trip-classic.md).
// A table on purpose, so the order is easy to change. Pressure is the Normal/Hard switch the game already has.

export interface LadderNode {
  encounter: string;
  /** The Pressure the Headliner (and its Pickup Games) play at. */
  pressure: Difficulty;
  /** The last Week of a Leg: a Rivalry Game, which pays extra. */
  rivalry?: boolean;
}

export interface Leg {
  name: string;
  /** Weeks of the Road Trip, 1-based and inclusive. */
  from: number;
  to: number;
}

export const LEGS: Leg[] = [
  { name: 'Leg I · The Road', from: 1, to: 3 },
  { name: 'Leg II · The Frontier', from: 4, to: 9 },
  { name: 'Leg III · The Deep Wild', from: 10, to: 14 },
  { name: 'Finale', from: 15, to: 16 },
];

const n = (encounter: string, pressure: Difficulty = 'normal', rivalry = false): LadderNode => ({ encounter, pressure, rivalry });

export const LADDER: LadderNode[] = [
  // Leg I
  n('caravan-run'),
  n('tavern-brawl'),
  n('tavern-brawl', 'hard', true),
  // Leg II
  n('goblin-raid'),
  n('crypt'),
  n('standing-stones'),
  n('goblin-raid', 'hard'),
  n('crypt', 'hard'),
  n('dragon-lair', 'normal', true),
  // Leg III
  n('caravan-run', 'hard'),
  n('standing-stones', 'hard'),
  n('dragon-lair', 'hard'),
  n('tavern-brawl', 'hard'),
  n('crypt', 'hard', true),
  // Finale
  n('goblin-raid', 'hard'),
  n('dragon-lair', 'hard'),
];

export const legOf = (week: number): Leg => LEGS.find((l) => week >= l.from && week <= l.to) ?? LEGS[LEGS.length - 1];
