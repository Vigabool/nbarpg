/**
 * Each encounter's own state, gathered for the shared types: its fields on an enemy (`Enemy` extends EncounterEnemy)
 * and its own field on the Game (`Game` extends EncounterGame). A new encounter adds its state.ts here, once in each.
 */
import type { CryptEnemy, CryptState } from './crypt/state';
import type { LairEnemy, LairState } from './dragon-lair/state';
import type { RaidEnemy, SiegeState } from './goblin-raid/state';
import type { CaravanEnemy, WagonState } from './caravan-run/state';
import type { BrawlEnemy, BrawlState } from './tavern-brawl/state';
import type { StonesEnemy, StonesState } from './standing-stones/state';
import type { HydraEnemy, HydraState } from './hydras-fen/state';

export interface EncounterEnemy extends RaidEnemy, CryptEnemy, LairEnemy, CaravanEnemy, BrawlEnemy, StonesEnemy, HydraEnemy {}

export interface EncounterGame {
  /** The Goblin Raid's siege: the gate, the ram, the rout and the tolls paid. */
  siege?: SiegeState;
  /** The Crypt: the ritual and the Wight's bounty. */
  crypt?: CryptState;
  /** The Dragon's Lair: the heist. */
  lair?: LairState;
  /** The Caravan Run: the wagon on the road. */
  wagon?: WagonState;
  /** The Tavern Brawl: the floor, the rivals and the Bouncer. */
  brawl?: BrawlState;
  /** The Standing Stones: the Circle and the Sway. */
  stones?: StonesState;
  /** The Hydra's Fen: the seared stumps, the tenders and the Heart. */
  hydra?: HydraState;
}
