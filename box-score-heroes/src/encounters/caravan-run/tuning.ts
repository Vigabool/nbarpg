/**
 * The Caravan Run's own settings: its group of the game's tuning (Tuning extends EncounterTuning, encounters/tuning.ts).
 * Every key starts with "wagon" or names the Caravan's own pieces, so no other encounter reads them. Placeholders for the
 * simulator (docs/concept-caravan-run.md).
 */
export interface CaravanTuning {
  /** Miles the wagon rolls on a play that leaves the road clear, and what each mile scores. */
  wagonSpeed: number;
  wagonMilePoints: number;
  /** The city's mile, and the bonus for reaching it. */
  wagonCity: number;
  wagonArrival: number;
  /** Stalled: each raider standing scores this every enemy turn; Hard adds 1 for every wagonHardStall raiders. */
  wagonStall: number;
  wagonHardStall: number;
  /** The Ogre holds the bridge: what he scores every enemy turn (Hard: wagonHardFord). */
  wagonFord: number;
  wagonHardFord: number;
  /** Raiders in the road at tip-off, and how many step into it every enemy turn on each leg (Q1 to Q4); their HP. */
  wagonStart: number;
  wagonStepQ1: number;
  wagonStepQ2: number;
  wagonStepQ3: number;
  wagonStepQ4: number;
  wagonRaiderHp: number;
  /** What a raider's takedown scores (the wagon's roll is the payoff for clearing them). */
  wagonRaiderPoints: number;
  /** The possession the Axe Thrower (the steals leader, the Captain's second striker) arrives on (1: tip-off; at most 4). */
  wagonAxeP: number;
  /** The most raiders the road holds: no more step in (or answer the whistle) while it's full. */
  wagonRoadCap: number;
  /** The Bandit Captain whistles up a raider every this many enemy turns (0 = never). */
  wagonWhistle: number;
  /** The Bruiser's Armor. */
  wagonBruiserArmor: number;
  /** The Firebrand's Torch: thrown every this many enemy turns, rolling the wagon back this many miles and scoring this. */
  wagonTorchEvery: number;
  wagonTorchBack: number;
  wagonTorchPoints: number;
  /** The Firebrand arrives with his torch lit (1) or lights it on his first turn (0). */
  wagonTorchLit: number;
  /** The least damage in one hit that knocks a lit torch away (1: any hit, a splash too). */
  wagonTorchKnock: number;
}

export const CARAVAN_TUNING: CaravanTuning = {
  wagonSpeed: 1,
  wagonMilePoints: 2,
  wagonCity: 7,
  wagonArrival: 6,
  wagonStall: 1,
  wagonHardStall: 3,
  wagonFord: 5,
  wagonHardFord: 6,
  wagonStart: 3,
  wagonStepQ1: 2,
  wagonStepQ2: 2,
  wagonStepQ3: 2,
  wagonStepQ4: 2,
  wagonRaiderHp: 9,
  wagonRaiderPoints: 1,
  wagonAxeP: 2,
  wagonRoadCap: 4,
  wagonWhistle: 2,
  wagonBruiserArmor: 1,
  wagonTorchEvery: 2,
  wagonTorchBack: 1,
  wagonTorchPoints: 3,
  wagonTorchLit: 1,
  wagonTorchKnock: 4,
};
