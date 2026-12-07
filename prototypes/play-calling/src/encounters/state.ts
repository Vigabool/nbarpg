/**
 * Each encounter's own state, gathered for the shared types: its fields on an enemy (`Enemy` extends EncounterEnemy)
 * and its own field on the Game (`Game` extends EncounterGame). A new encounter adds its state.ts here, once in each.
 */
import type { CryptEnemy, CryptState } from './crypt/state';
import type { LairEnemy, LairState } from './dragon-lair/state';
import type { RaidEnemy, SiegeState } from './goblin-raid/state';

export interface EncounterEnemy extends RaidEnemy, CryptEnemy, LairEnemy {}

export interface EncounterGame {
  /** The Goblin Raid's siege: the gate, the ram, the rout and the tolls paid. */
  siege?: SiegeState;
  /** The Crypt: the ritual and the Wight's bounty. */
  crypt?: CryptState;
  /** The Dragon's Lair: the heist. */
  lair?: LairState;
}
