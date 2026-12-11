/**
 * Each encounter's own group of settings, gathered for the shared Tuning (`Tuning` extends EncounterTuning) and its
 * defaults (DEFAULT_TUNING spreads ENCOUNTER_TUNING). New encounters keep their settings here, in their folder's
 * tuning.ts; the first three encounters' settings stay in engine/tuning.ts's flat list (agreed Dec 6, 2026). A new
 * encounter adds its tuning.ts here, once in each.
 */
import { CARAVAN_TUNING, type CaravanTuning } from './caravan-run/tuning';
import { BRAWL_TUNING, type BrawlTuning } from './tavern-brawl/tuning';
import { STONES_TUNING, type StonesTuning } from './standing-stones/tuning';
import { HYDRA_TUNING, type HydraTuning } from './hydras-fen/tuning';

export interface EncounterTuning extends CaravanTuning, BrawlTuning, StonesTuning, HydraTuning {}

export const ENCOUNTER_TUNING: EncounterTuning = { ...CARAVAN_TUNING, ...BRAWL_TUNING, ...STONES_TUNING, ...HYDRA_TUNING };
