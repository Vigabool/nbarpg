// The Dragon's Lair: a heist on a sleeping dragon's hoard (see docs/play-calling-handoff.md).
import type { EncounterDef } from '../types';
import { lairValue } from './bot';
import { noiseFrame, wakesNow } from './rules';
import { chantTurn, lairTurn, settleLoot, wake } from './turn';

export const dragonLair: EncounterDef = {
  id: 'dragon-lair',
  turnStart(g, frames) {
    // A slain dragon ends the game before the horde can answer.
    if (g.lair?.slain) return true;
    // What the party's play added to the sleep meter.
    noiseFrame(g, frames);
  },
  setups(g, frames) {
    // The Scale Priest's chant, then the dragon wakes if the meter is full or a hit stirred it.
    chantTurn(g, frames);
    if (wakesNow(g)) wake(g, frames);
  },
  // Snares and vents, the Trapper, the Gorger, the kobolds and the Wyrmling, and the dragon's breath.
  objective: (g, t) => lairTurn(g, t.frames),
  objectiveValue: lairValue,
  final: settleLoot,
};
