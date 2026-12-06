// The Crypt: the Necromancer's ritual to halftime, then the Lich or the Wraith (see docs/play-calling-handoff.md).
// Its rules still live in engine.ts; they move here in the Crypt's slice of the encounter refactor.
import { cryptObjective } from '../../engine';
import type { EncounterDef } from '../types';

export const crypt: EncounterDef = {
  id: 'crypt',
  seedSalt: 104729,
  objective: cryptObjective,
};
