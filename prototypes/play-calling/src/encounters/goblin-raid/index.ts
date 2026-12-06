// The Goblin Raid: the siege on the city gate (see docs/play-calling-handoff.md).
// Its rules still live in engine.ts; they move here in the Goblin Raid's slice of the encounter refactor (the last).
import { raidObjective } from '../../engine';
import type { EncounterDef } from '../types';

export const goblinRaid: EncounterDef = {
  id: 'goblin-horde',
  // A helper on an optional pass stands in for a missing attacker (the Chieftain strikes himself).
  standIns: true,
  objective: raidObjective,
};
