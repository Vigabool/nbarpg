// The Crypt: the Necromancer's ritual to halftime, then the Lich or the Wraith (see docs/play-calling-handoff.md).
// Its helpers are in rules.ts and its enemy turn in turn.ts; the rest of its rules move here slice by slice.
import type { EncounterDef } from '../types';
import { cryptAfterCall, cryptObjective, raiseDead } from './turn';

export const crypt: EncounterDef = {
  id: 'crypt',
  seedSalt: 104729,
  setups: raiseDead,
  afterCall: cryptAfterCall,
  objective: cryptObjective,
};
