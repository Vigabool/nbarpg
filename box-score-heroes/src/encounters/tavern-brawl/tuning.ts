/**
 * The Tavern Brawl's own settings: its group of the game's tuning (encounters/tuning.ts). Every key starts with "brawl".
 * Placeholders for the simulator (docs/concept-tavern-brawl.md).
 */
export interface BrawlTuning {
  /** Drunken brawlers on the floor at tip-off, how many stagger in every enemy turn, the most the room holds, their HP and takedown points. */
  brawlStart: number;
  brawlStep: number;
  brawlCap: number;
  brawlerHp: number;
  brawlerPoints: number;
  /** The damages: what each brawler standing breaks every enemy turn; Hard adds 1 for every brawlHardDamages of them. */
  brawlDamages: number;
  brawlHardDamages: number;
  /** The floor: the most items on it, and how many the brawl knocks loose every enemy turn. */
  brawlFloor: number;
  brawlDrop: number;
  /** The possession (1-based) each item after the Chair and the Mug is first on the floor for (1: there at tip-off): the Poker, the Pot lid, the Bottle, the Rug. */
  brawlPokerP: number;
  brawlLidP: number;
  brawlBottleP: number;
  brawlRugP: number;
  /** The Mug's heal, and the Pot lid's Armor. */
  brawlMugHeal: number;
  brawlLidArmor: number;
  /** Brick grabs the item he eyes if it's still on the floor (1) and swings with it: this much on his strike. */
  brawlHordeGrabs: number;
  brawlBrickGrab: number;
  /** Out cold: a rival taken down gets back up once, this many possessions later, at half HP (0: never). */
  brawlComeback: number;
  /** The possession the Pickpocket (the steals leader, Dodge) arrives on. */
  brawlPickpocketP: number;
  /** The Arm-Wrestler's Armor, and the Bouncer's. */
  brawlWrestlerArmor: number;
  brawlGrogArmor: number;
  /** Throw Out: what a landed throw scores (Hard: brawlHardThrow). */
  brawlThrowPoints: number;
  brawlHardThrow: number;
  /** The Ballad: every this many enemy turns; each rival's strike + this, and each brawler breaks this many. */
  brawlBalladEvery: number;
  brawlBalladBonus: number;
  brawlBalladBreaks: number;
}

export const BRAWL_TUNING: BrawlTuning = {
  brawlStart: 3,
  brawlStep: 2,
  brawlCap: 5,
  brawlerHp: 9,
  brawlerPoints: 1,
  brawlDamages: 1,
  brawlHardDamages: 3,
  brawlFloor: 4,
  brawlDrop: 1,
  brawlPokerP: 4,
  brawlLidP: 7,
  brawlBottleP: 1,
  brawlRugP: 9,
  brawlMugHeal: 6,
  brawlLidArmor: 3,
  brawlHordeGrabs: 1,
  brawlBrickGrab: 4,
  brawlComeback: 2,
  brawlPickpocketP: 2,
  brawlWrestlerArmor: 3,
  brawlGrogArmor: 1,
  brawlThrowPoints: 4,
  brawlHardThrow: 5,
  brawlBalladEvery: 2,
  brawlBalladBonus: 3,
  brawlBalladBreaks: 2,
};
