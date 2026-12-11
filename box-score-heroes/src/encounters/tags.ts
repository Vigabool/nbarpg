/**
 * Every encounter's own events: their tags (the `Tag` union in events.ts takes them in) and their words, by kind. A new
 * encounter adds its folder's tags.ts here, once in each list.
 */
import { CRYPT_TAG_WORDS, type CryptTag } from './crypt/tags';
import { LAIR_TAG_WORDS, type LairTag } from './dragon-lair/tags';
import { RAID_TAG_WORDS, type RaidTag } from './goblin-raid/tags';
import { CARAVAN_TAG_WORDS, type CaravanTag } from './caravan-run/tags';
import { BRAWL_TAG_WORDS, type BrawlTag } from './tavern-brawl/tags';
import { STONES_TAG_WORDS, type StonesTag } from './standing-stones/tags';
import { HYDRA_TAG_WORDS, type HydraTag } from './hydras-fen/tags';
import type { TagWords } from './tagWords';

export type EncounterTag = RaidTag | CryptTag | LairTag | CaravanTag | BrawlTag | StonesTag | HydraTag;

/** Each encounter's tag words, by encounter (registry.test.ts checks that no two share a kind). */
export const ENCOUNTER_TAG_WORDS = [
  RAID_TAG_WORDS,
  CRYPT_TAG_WORDS,
  LAIR_TAG_WORDS,
  CARAVAN_TAG_WORDS,
  BRAWL_TAG_WORDS,
  STONES_TAG_WORDS,
  HYDRA_TAG_WORDS,
] as const;

const BY_KIND: Record<string, TagWords<never> | undefined> = Object.assign({}, ...ENCOUNTER_TAG_WORDS);

/** The words for an encounter's own tag; none for a shared tag. */
export function tagWords<T extends { ev: string }>(t: T): TagWords<T> | undefined {
  return BY_KIND[t.ev] as TagWords<T> | undefined;
}
