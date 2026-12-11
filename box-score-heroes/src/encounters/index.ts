// The encounters' rules, by id (one of the three registries: content.ts's ENCOUNTER_LIST gives the ids, and the
// type-check fails if one is missing here). Each one's code lives in its folder; the engine calls its hooks (types.ts).
// The map is built on first use: the encounters import the engine, which imports this file.
import type { Encounter } from '../content';
import { crypt } from './crypt';
import { dragonLair } from './dragon-lair';
import { goblinRaid } from './goblin-raid';
import { caravanRun } from './caravan-run';
import { tavernBrawl } from './tavern-brawl';
import { standingStones } from './standing-stones';
import { hydrasFen } from './hydras-fen';
import type { EncounterDef } from './types';

export type { EncounterDef, TurnCtx } from './types';

let defs: Record<Encounter, EncounterDef> | undefined;

export function encounterDef(id: Encounter): EncounterDef {
  defs ??= {
    'goblin-raid': goblinRaid,
    crypt,
    'dragon-lair': dragonLair,
    'caravan-run': caravanRun,
    'tavern-brawl': tavernBrawl,
    'standing-stones': standingStones,
    'hydras-fen': hydrasFen,
  };
  return defs[id];
}

/** The destroy-the-horde ending in this encounter's words: what happened, and why the game ends. */
export const destroyedText = (id: Encounter) => encounterDef(id).destroyedText ?? { what: 'the horde is destroyed', why: 'no one left and no one coming' };
