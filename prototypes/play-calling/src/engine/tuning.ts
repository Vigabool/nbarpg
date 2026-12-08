/**
 * The game's tuning: every number the rules read (HP, damage, points, chances), and the defaults the game ships with.
 */
import { ENCOUNTER_TUNING, type EncounterTuning } from '../encounters/tuning';

export interface Tuning extends EncounterTuning {
  gateHp: number;
  /** The minions' HP, where the encounter doesn't set its own (the Goblin Raid's goblins). */
  minionHp: number;
  /** The Crypt's skeletons (each minion type has its own HP). */
  skeletonHp: number;
  shotPoints: number;
  championPoints: number;
  bossPoints: number;
  bountyPoints: number;
  usagePerTouch: number;
  hordeDamage: number;
  championHp: number;
  /** Hard: Champions' HP and damage ×. */
  hardMult: number;
  hordeHitPoints: number;
  /** Hard: a Champion's hit scores this instead of hordeHitPoints (0 = the same). */
  hardHitPoints: number;
  /** The ram scores 1 per this much damage to the gate. */
  ramPer: number;
  /** The objective's push: +this each turn the ram hits the gate or the Ritual grows. */
  pushPoints: number;
  /** A Champion (not the boss) taken down comes back at half HP this many possessions later, once (0 = never). */
  champReturn: number;
  /** Defense: each hero off the ball adds this chance (× its defensive tier) to stop the horde's play. */
  stopBase: number;
  /** The most that defense can reach. */
  stopCap: number;
  /** Armor on the hero the horde's play is aimed at adds this to the stop chance per point (0 = off; the cap still holds). */
  armorStop?: number;
  /** Provoke's Armor goes to the hero the horde's play is aimed at (the Warrior if its striker is Taunted), not the finisher (1 = on). */
  armorGuard?: number;
  /** The Hexer's Hex (Enervate in the Crypt) takes away a hero's Dodge. */
  hexClearsQuick?: boolean;
  /** The horde's fast break when your finisher is stopped. */
  turnoverPoints: number;
  /** The Crypt: what the ritual scores each enemy turn while it lasts (to halftime, or until the Necromancer falls). */
  ritualClock: number;
  /** The Necromancer is warded while at least this many skeletons stand. */
  wardMin: number;
  /** The bounty for taking down the Necromancer before halftime (the ritual breaks). */
  necroBounty: number;
  /** The Lich's takedown value. */
  lichPoints: number;
  /** The Lich's HP ×, over the boss's (it's the fight the ritual was for). */
  lichHp: number;
  /** The Death Bolt: this × the Lich's hit, every enemy turn, ignoring Armor. */
  boltMult: number;
  /** Hard: the ritual scores this much more each turn. */
  hardClock: number;
  /** The phylactery's HP (holy damage only). */
  phylacteryHp: number;
  /** The phylactery's takedown value. */
  phylacteryPoints: number;
  /** The Wraith's Wail: this share of its hit, every enemy turn, ignoring Armor. */
  wailMult: number;
  /** The Wraith re-forms this many possessions after it's destroyed, while the phylactery stands. */
  wraithReform: number;
  /** The Crypt raises 1 skeleton per this many opposing points. */
  skeletonPer: number;
  /** At most this many goblins crew the ram (each of the first four pushes a quarter of the hit, each extra adds 1). */
  ramCap: number;
  /** The Wight's Unholy Vigor: the ritual scores this much more each turn while it stands. */
  vigor: number;
  /** The Crypt's Shambling Mass starts at this share of its Champion's hit. */
  massStart: number;
  /** Its hit grows this much for each skeleton it absorbs (one each enemy turn). */
  massGrowth: number;
  /** The Crypt's open graves at the start (each raises a skeleton every enemy turn while the ritual lasts). */
  graves: number;
  /** Each open grave adds this much to the ritual every enemy turn (0 = off). */
  graveRitual: number;
  /** After the ritual, the phylactery can't be hit while this many skeletons stand (0 = off). */
  phylWard: number;
  /** The skeletons guard the phylactery from the start, not only after the ritual. */
  phylWardAlways?: boolean;
  /** The dead are loose: once the ritual ends, standing skeletons score 1 each enemy turn, up to this many (0 = off). */
  deadLoose: number;
  /** …not counting this many skeletons. */
  deadLooseFree: number;
  /** At halftime the open graves sink: no more points for closing them (1 = on, 0 = off). */
  graveSink: number;
  /** Destroying the horde (clearing the board) scores this for each possession left, at least once. */
  clearBonus: number;
  /** The Crypt's dead: 1 = a weapon kill leaves a bone pile that rises again; 0 = any kill sticks; 2 = only fire and holy damage touch skeletons. */
  restless: number;
  /** The Crypt: wounded skeletons heal to full at the end of every possession (1 = on). */
  reknit: number;
  /** The Goblin Raid: how many Sappers (one a quarter from Q1), their HP and takedown points. */
  sappers: number;
  sapperHp: number;
  sapperPoints: number;
  /** A charge's gate damage (× the Sapper's tier). */
  chargeGate: number;
  /** A charge's HP: a real hit defuses it, a splash (Spacing's 2 to all) doesn't. */
  chargeHp: number;
  /** A Sapper plants again this many enemy turns after its last charge. */
  sapperReplant: number;
  /** The Goblin Raid: the Sharpshooter's arrival quarter. */
  sharpQ: number;
  /** The Chieftain strikes when no other Champion can (1 = on). */
  chiefStrikes: number;
  /** What the Chieftain adds to his own strike. */
  chiefBonus: number;
  /**
   * The Wolf Riders: this many outriders arrive in quarter wolfQ (0 = none), with wolfHp HP, Dodge, worth wolfPoints.
   * The rout doesn't send them home. Each torches the gate for wolfGate a turn while it stands, then raids for wolfRaid.
   */
  wolfRiders: number;
  wolfQ: number;
  wolfHp: number;
  wolfGate: number;
  wolfRaid: number;
  wolfPoints: number;
  /**
   * The Chieftain leads from behind the lines (1 = on): out of reach (no hit, splash or pick touches him) until the
   * horde calls him as its finisher, which shows in Horde calls a possession before he strikes. He still Rallies and Commands.
   */
  chiefAloof: number;
  /** What the gate falling scores. */
  breachBonus: number;
  /** The Bugbear Brute (1 = on): arrives in quarter bruteQ with Taunt and bruteArmor, bruteHp × the average Champion's HP. */
  brute: number;
  bruteQ: number;
  bruteArmor: number;
  bruteHp: number;
  /** The Brute answers the call (1 = on): it arrives the turn after the last hitter falls, if that's before bruteQ. */
  bruteEarly: number;
  /**
   * The horde hunts your top scorer (1 = on): in the second half, Storm the Walls aims at the hero who has scored the
   * most (lowest HP breaks a tie) instead of the one with the least HP left.
   */
  huntStar: number;
  /** The Goblin Firebomber (1 = on): arrives with the Brute (bruteQ), fbHp × the average Champion's HP; its Firepot hits every hero for fbSplash. */
  firebomber: number;
  fbHp: number;
  fbSplash: number;
  /** A called strike that lands on the hunted top scorer scores this much more. */
  huntBonus: number;
  /** The Wolf Riders are Dodge (1 = on). */
  wolfQuick: number;
  /** At the rout, the goblins on the field flee too unless the gate has fallen (1 = on). */
  routGoblins: number;
  /** The berserk Troll can't be Taunted or Disabled (1 = on). */
  berserkImmune: number;
  /** A hit of at least this much on the Shaman about to strike breaks its spell (a splash doesn't). */
  boltBreak: number;
  /** The Shaman's Earthquake: strikes every this many enemy turns, for this much gate damage (× its tier). */
  boltCharge: number;
  boltGate: number;
  /** The Troll's HP × (over its Champion's), and its toll: this × its hit on each finisher that damages the Chieftain. */
  trollHp: number;
  tollMult: number;
  /** The toll is also paid by finishers on the Troll itself (1 = on). */
  tollOnTroll: number;
  /** Enablers that damage the Chieftain (or the Troll) pay the toll too (1 = on). */
  tollEnablers: number;
  /** The berserk Troll's Rampage: this × its hit, every enemy turn, ignoring Armor. */
  rampageMult: number;
  /** The Troll's toll and Rampage can't be dodged by a hero with Dodge (1 = on). */
  trollSure: number;
  /** The Chieftain's Rally: this many goblins every other enemy turn. */
  rallyGoblins: number;
  /** Pillage scores at most this much a turn (0 = no cap). */
  pillageCap: number;
  /** The Dragon's Lair: the kobolds' HP. */
  koboldHp: number;
  /** The sleep meter: the dragon wakes when the noise reaches this. */
  sleepMax: number;
  /** Noise: a chest opened, a kobold taken down, a Champion taken down, an area move (Spacing, Chain Lightning, Volley, Meteor). */
  noiseChest: number;
  noiseKobold: number;
  noiseChampion: number;
  noiseArea: number;
  /** The sleeping breath: snoreBase a turn, +1 for every snoreStep noise on the meter. */
  snoreBase: number;
  snoreStep: number;
  /** Hard: the sleeping breath scores this much more each turn. */
  hardSnore: number;
  /** Treasure chests: how many (two in Q1, then one in Q2 and one in Q3), their HP, points and gold. One is a Mimic. */
  chests: number;
  chestHp: number;
  /** At most this many kobolds guard each chest (the rest are loose). */
  chestGuards: number;
  /** Each enemy turn, up to this many loose kobolds move to guard chests short of guards (one per chest; 0 = off). */
  koboldRoam: number;
  chestPoints: number;
  chestGold: number;
  /** The Mimic, once revealed: HP, hit and takedown points. */
  mimicHp: number;
  mimicDamage: number;
  /** The Scale Priest's chant: completes every chantCharge enemy turns for chantNoise on the meter (awake: heals the dragon chantHeal × its tier). */
  chantCharge: number;
  chantNoise: number;
  chantHeal: number;
  /** The Kobold Trapper's snares: one every snareEvery turns, hitting for snareDamage × its tier; a snare's HP. */
  snareEvery: number;
  snareDamage: number;
  snareHp: number;
  /** The fixed fire vents: how many, HP, damage, and how often each erupts. */
  vents: number;
  ventHp: number;
  ventDamage: number;
  ventEvery: number;
  /** The Wyrmling snatches up to this much gold a turn. */
  stealGold: number;
  /** The dragon: HP × (over the boss's), the ambush's damage ×, its takedown points. */
  dragonHp: number;
  ambushMult: number;
  dragonPoints: number;
  /** Fire Breath, awake: this × the dragon's hit to every hero (Armor counts), +1 for every furyPer gold held right now (live fury); it scores breathPoints. */
  breathMult: number;
  breathPoints: number;
  /** Awake, the dragon strikes in the horde's called plays: 0 off, 1 after the other hitters, 2 first. */
  dragonCalls: number;
  furyPer: number;
  /** The Gorger (Q3): HP gorgerHp + gorgerPerMeal per first-half body, at most gorgerCap. */
  gorgerHp: number;
  gorgerPerMeal: number;
  gorgerCap: number;
  /** Its digestion each turn: gorgerDmg, +1 per gorgerDmgStep meals (ignores Armor). */
  gorgerDmg: number;
  gorgerDmgStep: number;
  /** A single hit this big breaks its rear. */
  gorgerBreak: number;
  /** Damage on it that cuts a swallowed hero out (+cutPoints). */
  cutOut: number;
  cutPoints: number;
  /** The horde scores this per turn of digestion. */
  digestPoints: number;
  gorgerPoints: number;
  /** Its arrival's noise on the sleep meter. */
  gorgerNoise: number;
  /** A digested hero: it heals and grows by this. */
  gorgerFeed: number;
  /** Slaying the dragon opens the hoard: this much gold. */
  hoardGold: number;
}
export const DEFAULT_TUNING: Tuning = {
  gateHp: 70,
  minionHp: 9,
  skeletonHp: 7,
  shotPoints: 2,
  championPoints: 4,
  bossPoints: 8,
  bountyPoints: 6,
  // A drafted lineup's picked games total about 136 true usage (median over weeks 1–20 and all four draft modes), so 3.8 gives about 36 touches.
  usagePerTouch: 3.8,
  hordeDamage: 0.75,
  championHp: 1,
  hardMult: 1,
  hordeHitPoints: 2,
  hardHitPoints: 3,
  ramPer: 3,
  pushPoints: 0,
  champReturn: 0,
  stopBase: 0.12,
  stopCap: 0.6,
  armorStop: 0.05,
  armorGuard: 1,
  hexClearsQuick: true,
  turnoverPoints: 2,
  ritualClock: 4,
  wardMin: 3,
  necroBounty: 3,
  lichPoints: 8,
  lichHp: 3,
  boltMult: 1.25,
  hardClock: 1,
  phylacteryHp: 30,
  phylacteryPoints: 4,
  wailMult: 0.75,
  wraithReform: 1,
  skeletonPer: 60,
  ramCap: 6,
  vigor: 1,
  massStart: 0.5,
  massGrowth: 4,
  graves: 4,
  graveRitual: 0,
  phylWard: 0,
  deadLoose: 8,
  deadLooseFree: 3,
  graveSink: 1,
  clearBonus: 2,
  restless: 0,
  reknit: 1,
  sappers: 3,
  sapperHp: 20,
  sapperPoints: 2,
  chargeGate: 12,
  chargeHp: 6,
  sapperReplant: 2,
  boltCharge: 2,
  boltBreak: 6,
  sharpQ: 1,
  chiefStrikes: 1,
  chiefBonus: 3,
  berserkImmune: 1,
  routGoblins: 1,
  wolfRiders: 3,
  wolfQ: 3,
  wolfHp: 12,
  wolfGate: 1,
  wolfRaid: 1,
  wolfPoints: 2,
  wolfQuick: 1,
  chiefAloof: 1,
  breachBonus: 5,
  brute: 1,
  bruteQ: 2,
  bruteArmor: 1,
  bruteHp: 0.8,
  bruteEarly: 0,
  huntStar: 1,
  firebomber: 1,
  fbHp: 0.7,
  fbSplash: 3,
  huntBonus: 3,
  boltGate: 10,
  trollHp: 1.5,
  tollMult: 0.6,
  tollOnTroll: 1,
  tollEnablers: 0,
  rampageMult: 0.75,
  trollSure: 1,
  rallyGoblins: 1,
  pillageCap: 4,
  koboldHp: 8,
  sleepMax: 30,
  noiseChest: 3,
  noiseKobold: 1,
  noiseChampion: 2,
  noiseArea: 2,
  snoreBase: 1,
  snoreStep: 8,
  hardSnore: 1,
  chests: 4,
  chestHp: 12,
  chestGuards: 2,
  koboldRoam: 1,
  chestPoints: 2,
  chestGold: 25,
  mimicHp: 24,
  mimicDamage: 8,
  chantCharge: 2,
  chantNoise: 4,
  chantHeal: 10,
  snareEvery: 2,
  snareDamage: 6,
  snareHp: 5,
  vents: 2,
  ventHp: 10,
  ventDamage: 6,
  ventEvery: 3,
  stealGold: 25,
  dragonHp: 2.25,
  ambushMult: 1.5,
  dragonPoints: 20,
  breathMult: 0.35,
  breathPoints: 3,
  dragonCalls: 2,
  furyPer: 25,
  gorgerHp: 40,
  gorgerPerMeal: 3,
  gorgerCap: 80,
  gorgerDmg: 6,
  gorgerDmgStep: 4,
  gorgerBreak: 12,
  cutOut: 15,
  cutPoints: 2,
  digestPoints: 2,
  gorgerPoints: 6,
  gorgerNoise: 5,
  gorgerFeed: 10,
  hoardGold: 50,
  // The newer encounters' own groups (encounters/tuning.ts).
  ...ENCOUNTER_TUNING,
};
