/**
 * The Hydra's Fen's own settings: its group of the game's tuning (encounters/tuning.ts). Every key starts with "hydra".
 * Placeholders for the simulator (docs/concept-hydras-fen.md).
 */
export interface HydraTuning {
  /** A head's HP (× a Champion's) and takedown points. */
  hydraHeadHp: number;
  hydraHeadPoints: number;
  /** A stump: how many heads regrow from it, after how many enemy turns (2: the end of the next enemy turn but one), and what searing it scores. */
  hydraRegrow: number;
  hydraStumpFuse: number;
  hydraSearPoints: number;
  /** A regrown head: HP and hit (× the head it grew from), takedown points; and the most heads the Hydra has at once. */
  hydraRegrowHp: number;
  hydraRegrowDmg: number;
  hydraRegrowPoints: number;
  hydraMaxHeads: number;
  /** The Hydra's body grows this many new heads (regrown heads) at the end of every enemy turn, up to the most it holds. */
  hydraGrow: number;
  /** The same, after the Hydra rises at halftime. */
  hydraGrowHalf: number;
  /** Venom: what each head standing scores at the end of every enemy turn. Hard: 1 more for every this many heads (0: off). */
  hydraVenom: number;
  hydraHardVenom: number;
  /** Hard: the venom scores this much more each turn while any head stands. */
  hydraHardFlat: number;
  /** The Heart: its HP (× the boss's), its Armor at tip-off (one per scale; each seared stump strips one), and its takedown points. */
  hydraHeartHp: number;
  hydraHeartArmor: number;
  hydraHeartPoints: number;
  /** The Tail (halftime): HP × a Champion's, Armor, Tail Sweep's hit (× the Tail's hit) to every hero, every this many enemy turns, and what it scores. */
  hydraTailHp: number;
  hydraTailArmor: number;
  hydraSweep: number;
  hydraSweepEvery: number;
  hydraSweepPoints: number;
  /** The Lizardfolk: their HP, and how many must stand for them to tear a seared stump open on an enemy turn (0: never). */
  hydraTenderHp: number;
  hydraLizardTear: number;
  /** A head killed by a fire or Piercing spread or split hit (not the step's main target) is seared too (1), or leaves a stump (0). */
  hydraSplashSears: number;
  /** A torn-open stump's points when it's seared again. */
  hydraTornPoints: number;
}

export const HYDRA_TUNING: HydraTuning = {
  hydraHeadHp: 0.6,
  hydraHeadPoints: 4,
  hydraRegrow: 2,
  hydraStumpFuse: 2,
  hydraSearPoints: 1,
  hydraRegrowHp: 0.4,
  hydraRegrowDmg: 0.75,
  hydraRegrowPoints: 1,
  hydraMaxHeads: 7,
  hydraGrow: 2,
  hydraGrowHalf: 1,
  hydraVenom: 1,
  hydraHardVenom: 0,
  hydraHardFlat: 0,
  hydraHeartHp: 2.25,
  hydraHeartArmor: 4,
  hydraHeartPoints: 8,
  hydraTailHp: 1.5,
  hydraTailArmor: 1,
  hydraSweep: 0.5,
  hydraSweepEvery: 2,
  hydraSweepPoints: 3,
  hydraTenderHp: 9,
  hydraLizardTear: 4,
  hydraSplashSears: 0,
  hydraTornPoints: 0,
};
