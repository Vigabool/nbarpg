/** The Goblin Raid's own state on the Game (`siege`) and on its enemies. */
import type { Cls } from '../../content';

/** The Goblin Raid's own fields on an enemy. */
export interface RaidEnemy {
  /** A Sapper (it plants charges at the gate). */
  sapper?: boolean;
  /** The Troll: guards the Chieftain with its toll; berserk once he falls. */
  troll?: boolean;
  berserk?: boolean;
  /** The Chieftain, leading from behind the lines: out of reach until he's called as the finisher. */
  aloof?: boolean;
  /** A charge's damage to the gate. */
  gateDmg?: number;
  /** The last hero who damaged it (the berserk Troll goes after them). */
  lastHitBy?: Cls;
}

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
