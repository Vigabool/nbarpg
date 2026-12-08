/** The Crypt's own state on the Game (`crypt`) and on its enemies. */

/** The Crypt's own fields on an enemy. */
export interface CryptEnemy {
  /** The Restless Dead: how many more times a weapon kill leaves a bone pile instead of ending it. */
  undead?: number;
  /** Its max HP before it last crumbled (Raise Dead brings it back at this). */
  prevMax?: number;
  /** The last hit on it was fire or holy (so a kill destroys the dead for good). */
  pureHit?: boolean;
  /** The Wraith: only spells and holy hits touch it, and the first one makes it solid for the possession. */
  intangible?: boolean;
  solid?: boolean;
  /** The Necromancer: works the ritual, warded while skeletons stand. */
  necro?: boolean;
  /** The Shambling Mass: how many skeletons it has absorbed (each one grows its hit). */
  absorbed?: number;
  /** The Wight: Unholy Vigor feeds the ritual; it casts Raise Dead. */
  wight?: boolean;
  /** The Lich after the Ritual raised it: Death Bolt every enemy turn. */
  enraged?: boolean;
}

export interface CryptState {
  /**
   * The ritual: 'ritual' while the Necromancer works it (to halftime), 'broken' once he falls before halftime, 'lich'
   * once he has transformed. scored = the horde's points from it.
   */
  ritual: { phase: 'ritual' | 'broken' | 'lich'; scored: number };
  /** The Wight's bounty: open until the end of Q1, won by taking it down by then. */
  bounty: 'open' | 'won' | 'lost';
}
