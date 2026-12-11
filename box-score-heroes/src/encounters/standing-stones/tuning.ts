/**
 * The Standing Stones' own settings: its group of the game's tuning (encounters/tuning.ts). Every key starts with
 * "stones". Placeholders for the simulator (docs/concept-standing-stones.md).
 */
export interface StonesTuning {
  /** The Sway each stone needs to be claimed (the four small stones, the Great Stone), and the damage on a stone that makes one Sway (counted over a play, rounded down). */
  stonesSmallSway: number;
  stonesBigSway: number;
  stonesSwayPer: number;
  /** One possession can make at most this share of a stone's Sway (a claim from nothing takes two possessions). */
  stonesPlayCap: number;
  /** The holder drains the Sway at this rate: its hits on a stone make this much of the Sway they would, its chant this much (rounded up). */
  stonesDrain: number;
  /** A claim scores this at once; the holder scores a hold at the end of each of its own turns, for each stone it holds (small and Great). After the eclipse the Great Stone's are × stonesEclipseMult. */
  stonesSmallClaim: number;
  stonesBigClaim: number;
  stonesSmallHold: number;
  stonesBigHold: number;
  stonesEclipseMult: number;
  /** Hard: the horde's hold scores this much more (for each stone). */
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
  /** The Stone Guardian boxes out the Great Stone: the party's Sway there is halved while it stands (1), unless the hit Pierces (1). Its HP × this, and its Armor. */
  stonesGuardianHalves: number;
  stonesGuardianPierce: number;
  stonesGuardianHp: number;
  stonesGuardianArmor: number;
  /** The briar ward (it soaks your attacks on any stone): its HP, and how many enemy turns it takes to regrow while the Druid stands. */
  stonesBriarHp: number;
  stonesBriarRegrow: number;
  /** The possession (1-based) the Fey Trickster (steals leader, Dodge) steps in on. */
  stonesTricksterP: number;
  /** Moonshot: every this many enemy turns (drawn one turn, loosed the next), the hit × this, and the hit on the Archer that spoils it. */
  stonesMoonEvery: number;
  stonesMoonMult: number;
  stonesMoonBreak: number;
  /** The Circle's blessing: the Horned King takes damage × this while the horde holds the Great Stone. */
  stonesBlessing: number;
  /** The Host's march: the horde scores 1 at the end of its turn for every this many chanters in the ring (0: off). */
  stonesMarch: number;
  /** Hard: the march's chanters per point (0: the same as Normal). */
  stonesHardMarch: number;
}

export const STONES_TUNING: StonesTuning = {
  stonesSmallSway: 11,
  stonesBigSway: 17,
  stonesSwayPer: 3,
  stonesPlayCap: 0.6,
  stonesDrain: 0.5,
  stonesSmallClaim: 1,
  stonesBigClaim: 3,
  stonesSmallHold: 1,
  stonesBigHold: 3,
  stonesEclipseMult: 2,
  stonesHardHold: 0,
  stonesChantStart: 4,
  stonesChantStep: 3,
  stonesHalfWave: 3,
  stonesRingCap: 7,
  stonesChanterHp: 10,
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
  stonesBlessing: 0.75,
  stonesMarch: 3,
  stonesHardMarch: 3,
};
