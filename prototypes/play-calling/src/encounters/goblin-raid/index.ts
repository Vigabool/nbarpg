// The Goblin Raid: the siege on the city gate (see docs/play-calling-handoff.md).
// Its helpers are in rules.ts and its objective turn in turn.ts; the rest of its rules move here slice by slice.
import { raidAfterCall, raidObjective, shamanTurn } from './turn';
import { raidAddEnemies, raidChampion, raidMoreChampions, raidQuarters } from './setup';
import { raidAfterHit, raidAfterStep, raidOnTakedown, raidTakedownOf } from './play';
import type { EncounterDef } from '../types';

export const goblinRaid: EncounterDef = {
  id: 'goblin-horde',
  champion: raidChampion,
  moreChampions: raidMoreChampions,
  quarters: raidQuarters,
  addEnemies: raidAddEnemies,
  // The siege: the gate's rout and the tolls paid.
  initialState: () => ({ siege: { routed: false, tolled: [] } }),
  // A helper on an optional pass stands in for a missing attacker (the Chieftain strikes himself).
  standIns: true,
  afterHit: raidAfterHit,
  afterStep: raidAfterStep,
  takedownOf: raidTakedownOf,
  onTakedown: raidOnTakedown,
  setups: shamanTurn,
  afterCall: raidAfterCall,
  objective: raidObjective,
};
