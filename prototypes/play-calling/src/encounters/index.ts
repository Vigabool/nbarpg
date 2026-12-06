// The encounters, by id. Each one's code lives in its folder; the engine calls its hooks (types.ts).
// The map is built on first use: the encounters import the engine, which imports this file.
import type { Encounter } from '../content';
import { crypt } from './crypt';
import { dragonLair } from './dragon-lair';
import { goblinRaid } from './goblin-raid';
import type { EncounterDef } from './types';

export type { EncounterDef, TurnCtx } from './types';

let defs: Record<Encounter, EncounterDef> | undefined;

export function encounterDef(id: Encounter): EncounterDef {
  defs ??= { 'goblin-horde': goblinRaid, crypt, 'dragon-lair': dragonLair };
  return defs[id];
}
