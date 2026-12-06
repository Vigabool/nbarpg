// The Goblin Raid: the siege on the city gate (see docs/play-calling-handoff.md).
// Its helpers are in rules.ts and its objective turn in turn.ts; the rest of its rules move here slice by slice.
import { raidObjective } from './turn';
import type { EncounterDef } from '../types';

export const goblinRaid: EncounterDef = {
  id: 'goblin-horde',
  // A helper on an optional pass stands in for a missing attacker (the Chieftain strikes himself).
  standIns: true,
  objective: raidObjective,
};
