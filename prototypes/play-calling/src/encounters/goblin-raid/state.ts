/** The Goblin Raid's own state on the Game (`siege`). */
import type { Cls } from '../../content';

/** The city gate. */
export interface Gate {
  hp: number;
  max: number;
  breached: boolean;
  dmg: number;
}

/**
 * The siege. routed: once the Chieftain falls (the goblins, Sappers and Shaman flee before a breach, no more waves);
 * avenger: the hero who took him down (the berserk Troll's first target); tolled: heroes the Troll hit back this
 * possession. ramBase: the ram's full hit, from the opponents' shooting; ramBonus: the horde's All hands adjustment;
 * chieftainTurns: enemy turns the Chieftain has been on the floor (he Rallies every other one).
 */
export interface SiegeState {
  routed: boolean;
  avenger?: Cls;
  tolled: Cls[];
  gate: Gate;
  ramBase: number;
  ramBonus: number;
  chieftainTurns: number;
}
