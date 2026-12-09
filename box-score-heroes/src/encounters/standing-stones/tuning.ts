/**
 * The Standing Stones' own settings: its group of the game's tuning (encounters/tuning.ts). Every key starts with
 * "stones". Placeholders for the simulator (docs/concept-standing-stones.md).
 */
export interface StonesTuning {
  /** The Sway: what fills it to a claim, and the damage on the Circle that makes one Sway (counted over a play, rounded down). */
  stonesSwayMax: number;
  stonesSwayPer: number;
  /** The holder drains the Sway at this rate: its hits on the Circle make this much of the Sway they would, its chant this much (rounded up). */
  stonesDrain: number;
  /** A claim scores this at once; the holder scores stonesHoldPoints at the end of each of its own turns. After the eclipse both are × stonesEclipseMult. */
  stonesClaimPoints: number;
  stonesHoldPoints: number;
  stonesEclipseMult: number;
  /** Hard: the horde's hold scores this much more. */
  stonesHardHold: number;
  /** Chanters: in the ring at tip-off, stepping in every enemy turn, a new wave at halftime, the most the ring holds, their HP and takedown points, and what each pushes the Sway on the horde's turn. */
  stonesChantStart: number;
  stonesChantStep: number;
  stonesHalfWave: number;
  stonesRingCap: number;
  stonesChanterHp: number;
  stonesChanterPoints: number;
  stonesChant: number;
  /** The Druid's Rite, a step in Gore (+Sway unless stopped), and the Horned King's Rite every enemy turn (Hard: + stonesHardRite). */
  stonesRiteStep: number;
  stonesKingRite: number;
  stonesHardRite: number;
  /** The Stone Guardian boxes out: the party's Sway is halved while it stands (1), unless the hit Pierces (1). Its HP × this, and its Armor. */
  stonesGuardianHalves: number;
  stonesGuardianPierce: number;
  stonesGuardianHp: number;
  stonesGuardianArmor: number;
  /** The briar ward: its HP, and how many enemy turns it takes to regrow while the Druid stands. */
  stonesBriarHp: number;
  stonesBriarRegrow: number;
  /** The possession (1-based) the Fey Trickster (steals leader, Dodge) steps in on. */
  stonesTricksterP: number;
  /** Moonshot: every this many enemy turns (drawn one turn, loosed the next), the hit × this, and the hit on the Archer that spoils it. */
  stonesMoonEvery: number;
  stonesMoonMult: number;
  stonesMoonBreak: number;
  /** The Circle's blessing: the Horned King takes damage × this while the horde holds the Circle. */
  stonesBlessing: number;
}

export const STONES_TUNING: StonesTuning = {
  stonesSwayMax: 8,
  stonesSwayPer: 5,
  stonesDrain: 0.5,
  stonesClaimPoints: 3,
  stonesHoldPoints: 3,
  stonesEclipseMult: 2,
  stonesHardHold: 0,
  stonesChantStart: 3,
  stonesChantStep: 2,
  stonesHalfWave: 3,
  stonesRingCap: 5,
  stonesChanterHp: 12,
  stonesChanterPoints: 1,
  stonesChant: 1,
  stonesRiteStep: 2,
  stonesKingRite: 3,
  stonesHardRite: 0,
  stonesGuardianHalves: 1,
  stonesGuardianPierce: 1,
  stonesGuardianHp: 1.5,
  stonesGuardianArmor: 2,
  stonesBriarHp: 6,
  stonesBriarRegrow: 2,
  stonesTricksterP: 2,
  stonesMoonEvery: 2,
  stonesMoonMult: 1.5,
  stonesMoonBreak: 8,
  stonesBlessing: 0.5,
};
