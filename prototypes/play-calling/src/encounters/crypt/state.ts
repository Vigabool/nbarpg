/** The Crypt's own state on the Game (`crypt`). */

export interface CryptState {
  /**
   * The ritual: 'ritual' while the Necromancer works it (to halftime), 'broken' once he falls before halftime, 'lich'
   * once he has transformed. scored = the horde's points from it.
   */
  ritual: { phase: 'ritual' | 'broken' | 'lich'; scored: number };
  /** The Wight's bounty: open until the end of Q1, won by taking it down by then. */
  bounty: 'open' | 'won' | 'lost';
}
